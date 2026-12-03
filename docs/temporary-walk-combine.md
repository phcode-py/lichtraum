# Temporary walk combining — for Philipp

**Status (3 December 2026):** both migrations are applied and Lena's account is on the access list. Access is managed in Supabase only; there is no Vercel/website setting.

This is a temporary tool for Lena's account. It appears in the editor of a finished walk after it is enabled. It combines two finished walks created by the same account, keeps the walk currently being edited, and removes the other walk from the list. Participants alone cannot combine walks.

**Risky when used:** this changes existing walk and photo associations and removes the second walk record. Review and back up the affected records before enabling it. Photograph and sketch files are never deleted, duplicated or reuploaded. Their owners, capture conditions, tags and sharing are retained. All photos attached to either walk remain attached to the result. Tracing layers are moved/combined by author; size limits reject the entire transaction rather than discarding entries. Tracing notes and sketch IDs from the second layer are regenerated to avoid collisions. Participants from both walks retain participation. A private input makes the combined walk private; the retained participants can access the result.

Route recordings are ordered by their start time, with distinct segments so gaps never become invented connecting lines. Distance is the sum of both recorded distances. Walking time is summed, capped at the combined elapsed span when recordings overlap. Dates span the earliest start through the latest finish. The current title is retained and both descriptions are kept; descriptions over 2,000 characters require shortening first. Totals can be adjusted afterward. Combining uses saved details, so the editor asks for unsaved edits to be saved or cancelled first.

## Enable after review

1. Review and test `supabase/migrations/20261203000000_combine_walks.sql` against a disposable database with existing walk, member admission, participant, description and map tracing migrations. Check rollback on all limits, same/different author layers, private/shared photos, unauthorized callers and competing combines. No live data should be used for testing.
2. Apply the migrations through the normal process: `20261203000000_combine_walks.sql` (empty access table + combine function) and `20261203010000_combine_walks_access_check.sql` (the yes/no check the website uses to show the tool). Neither runs a combine.
3. Switch the tool on for an account in Supabase only, using the database administrator:
   ```sql
   insert into public.temporary_walk_combine_access (user_id) values ('<account uuid>');
   ```
   The website asks the database (`can_combine_walks()`) whether to show the tool, and the combine function checks the same list again, so direct database calls are protected too. No redeploy is needed.
4. Confirm the control is absent for every other account, and that only two finished, owned walks can be selected.

## Remove later

Remove the account's row from the access list:
```sql
delete from public.temporary_walk_combine_access where user_id = '<account uuid>';
``` The UI disappears and both API and direct database calls are disabled. Already combined walks remain usable. The UI is isolated in `components/walk-combine.tsx`; remove its import/render in `walk-editor.tsx` when permanently retiring it. Do not delete any walks, photographs, files or tracing layers during retirement.

