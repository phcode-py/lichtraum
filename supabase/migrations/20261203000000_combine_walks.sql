-- PREPARED ONLY: Philipp must review/apply and configure the one allowed account.
-- Risky when invoked: combines saved walks, reassigns photos/layers and removes
-- the second walk row. Applying this file does not combine any existing walks.
create table public.temporary_walk_combine_access (
 user_id uuid primary key references auth.users(id)
);
alter table public.temporary_walk_combine_access enable row level security;
revoke all on public.temporary_walk_combine_access from public,anon,authenticated;
-- Only database administrators can enable an account; no client access.
create function public.combine_owned_walks(target_id uuid,source_id uuid)
returns setof public.walks language plpgsql security definer set search_path='' as $$
declare
 target public.walks; source public.walks; first_walk public.walks; second_walk public.walks;
 route jsonb:='[]';
 layer record; existing_layer public.walk_map_tracings; merged_drawing jsonb; notes jsonb; sketches jsonb;
 combined_description text; started timestamptz; ended timestamptz;
begin
 if auth.uid() is null or not public.is_member()
 or not exists(select 1 from public.temporary_walk_combine_access a where a.user_id=auth.uid()) then raise insufficient_privilege; end if;
 if $1=$2 then raise exception using errcode='22023',message='Choose two different walks.';end if;
 -- Consistent lock order also prevents two simultaneous combines from racing.
 perform 1 from public.walks w where w.id in ($1,$2) order by w.id for update;
 select * into target from public.walks w where w.id=$1;
 select * into source from public.walks w where w.id=$2;
 if target.id is null or source.id is null or target.owner<>auth.uid() or source.owner<>auth.uid()
 or target.status<>'ended' or source.status<>'ended' or target.ended_at is null or source.ended_at is null then raise insufficient_privilege;end if;
 if jsonb_array_length(target.path)+jsonb_array_length(source.path)>50000 then raise exception using errcode='22023',message='These routes are too large to combine without losing points.';end if;
 combined_description:=concat_ws(E'\n\n',nullif(target.description,''),nullif(source.description,''));
 if char_length(combined_description)>2000 then raise exception using errcode='22023',message='Shorten the walk descriptions before combining them (2,000 characters together).';end if;
 started:=least(target.started_at,source.started_at);ended:=greatest(target.ended_at,source.ended_at);
 if target.distance_m+source.distance_m>1000000 then raise exception using errcode='22023',message='The combined distance must be below 1,000 km.';end if;
 if (select count(distinct p.user_id) from public.walk_participants p where p.walk_id in ($1,$2) and p.active)>20 then raise exception using errcode='22023',message='A combined walk can have up to 20 other people.';end if;
 if (target.started_at,target.id)<=(source.started_at,source.id) then first_walk:=target;second_walk:=source;else first_walk:=source;second_walk:=target;end if;
 -- Separate segment numbers preserve pauses and avoid drawing a false connector.
 with points as (
  select 0 as recording,e.ordinality as position,e.value as point from jsonb_array_elements(first_walk.path) with ordinality e
  union all select 1,e.ordinality,e.value from jsonb_array_elements(second_walk.path) with ordinality e
 ), boundaries as (
  select *,case when lag(recording) over track is distinct from recording
   or lag(point->3) over track is distinct from point->3 then 1 else 0 end as new_segment
  from points window track as (order by recording,position)
 ), numbered as (
  select *,sum(new_segment) over(order by recording,position)-1 as segment from boundaries
 ) select coalesce(jsonb_agg(jsonb_build_array(point->0,point->1,point->2,segment) order by recording,position),'[]') into route from numbered;
 -- Retain every tracing author's layer. Reject limits rather than discard work.
 for layer in select * from public.walk_map_tracings t where t.walk_id=$2 order by t.owner for update loop
  select * into existing_layer from public.walk_map_tracings t where t.walk_id=$1 and t.owner=layer.owner for update;
  if found then
   select coalesce(jsonb_agg(value||jsonb_build_object('id',gen_random_uuid()::text)),'[]') into notes from jsonb_array_elements(layer.drawing->'notes');
   select coalesce(jsonb_agg(value||jsonb_build_object('id',gen_random_uuid()::text)),'[]') into sketches from jsonb_array_elements(layer.drawing->'sketches');
   merged_drawing:=jsonb_build_object('strokes',(existing_layer.drawing->'strokes')||(layer.drawing->'strokes'),'notes',(existing_layer.drawing->'notes')||notes,'sketches',(existing_layer.drawing->'sketches')||sketches);
   if not public.valid_walk_map_tracing(merged_drawing,layer.owner) then raise exception using errcode='22023',message='The tracing papers are too large to combine without losing work (200 lines, 50 notes and 3 sketches per person).';end if;
   update public.walk_map_tracings t set drawing=merged_drawing,revision=t.revision+1,updated_at=now() where t.walk_id=$1 and t.owner=layer.owner;
   delete from public.walk_map_tracings t where t.walk_id=$2 and t.owner=layer.owner;
  else
   update public.walk_map_tracings t set walk_id=$1,revision=t.revision+1,updated_at=now() where t.walk_id=$2 and t.owner=layer.owner;
  end if;
 end loop;
 insert into public.walk_participants(walk_id,user_id,name,active)
 select $1,p.user_id,p.name,true from public.walk_participants p where p.walk_id=$2 and p.active
 on conflict on constraint walk_participants_pkey do update set active=true;
 update public.photos p set walk=$1::text where p.walk=$2::text;
 update public.walks w set path=route,description=combined_description,started_at=started,ended_at=ended,
 distance_m=target.distance_m+source.distance_m,
 duration_s=least(target.duration_s::bigint+source.duration_s::bigint,floor(extract(epoch from ended-started)))::integer,
 shared=target.shared and source.shared where w.id=$1;
 delete from public.walks w where w.id=$2;
 return query select * from public.walks w where w.id=$1;
end;$$;
revoke all on function public.combine_owned_walks(uuid,uuid) from public,anon;
grant execute on function public.combine_owned_walks(uuid,uuid) to authenticated;
