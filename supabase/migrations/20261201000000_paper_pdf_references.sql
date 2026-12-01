-- PREPARED ONLY. Philipp must review/apply this storage change separately.
-- Adds PDF attachments without replacing or deleting notes, files or buckets.
update storage.buckets
set allowed_mime_types=case when allowed_mime_types is null then null
 else array(select distinct mime from unnest(allowed_mime_types||array['application/pdf']) mime) end
where id='paper-references';

alter table public.correspondence_entries drop constraint if exists correspondence_entries_image_key_check;
alter table public.messages drop constraint if exists messages_image_key_check;
alter table public.correspondence_entries add constraint correspondence_entries_image_key_check check (image_key is null or image_key ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}(\.(mp4|webm|mov|pdf))?$');
alter table public.messages add constraint messages_image_key_check check (image_key is null or image_key ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}(\.(mp4|webm|mov|pdf))?$');

create or replace function public.paper_reference_can_attach(reference_key text) returns boolean
language sql stable security definer set search_path='' as $$
 select (select auth.uid()) is not null and reference_key like (select auth.uid())::text||'/%'
 and exists(select 1 from storage.objects o where o.bucket_id='paper-references' and o.name=reference_key
  and ((o.metadata->>'mimetype' in ('image/jpeg','image/png','image/webp') and (o.metadata->>'size')::bigint between 1 and 10485760)
    or (o.metadata->>'mimetype' in ('video/mp4','video/webm','video/quicktime') and (o.metadata->>'size')::bigint between 1 and 52428800)
    or (o.metadata->>'mimetype'='application/pdf' and o.name ~ '\.pdf$' and (o.metadata->>'size')::bigint between 1 and 52428800)));
$$;
revoke all on function public.paper_reference_can_attach(text) from public,anon,authenticated;
