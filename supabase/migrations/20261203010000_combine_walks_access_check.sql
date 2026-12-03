-- The walk-combine tool is switched on per account only in Supabase:
-- add or remove a row in public.temporary_walk_combine_access. No website setting.
-- This adds one read-only check the website uses to show or hide the tool.
-- It answers only for the signed-in account and changes no data.
create function public.can_combine_walks() returns boolean
language sql stable security definer set search_path = '' as $$
 select (select auth.uid()) is not null
  and exists (select 1 from public.temporary_walk_combine_access a where a.user_id = (select auth.uid()))
$$;
revoke all on function public.can_combine_walks() from public, anon;
grant execute on function public.can_combine_walks() to authenticated;
