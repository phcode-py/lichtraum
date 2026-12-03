# Temporary walk combining — for Philipp

Prepared locally; no live walk has been changed and the migration has not been applied.

This is a temporary tool for Lena's account. It appears in the editor of a finished walk after it is enabled. It combines two finished walks created by the same account, keeps the walk currently being edited, and removes the other walk from the list. Participants alone cannot combine walks.

**Risky when used:** this changes existing walk and photo associations and removes the second walk record. Review and back up the affected records before enabling it. Photograph and sketch files are never deleted, duplicated or reuploaded. Their owners, capture conditions, tags and sharing are retained. All photos attached to either walk remain attached to the result. Tracing layers are moved/combined by author; size limits reject the entire transaction rather than discarding entries. Tracing notes and sketch IDs from the second layer are regenerated to avoid collisions. Participants from both walks retain participation. A private input makes the combined walk private; the retained participants can access the result.

Route recordings are ordered by their start time, with distinct segments so gaps never become invented connecting lines. Distance is the sum of both recorded distances. Walking time is summed, capped at the combined elapsed span when recordings overlap. Dates span the earliest start through the latest finish. The current title is retained and both descriptions are kept; descriptions over 2,000 characters require shortening first. Totals can be adjusted afterward. Combining uses saved details, so the editor asks for unsaved edits to be saved or cancelled first.

## Enable after review

1. Review and test `supabase/migrations/20261203000000_combine_walks.sql` against a disposable database with existing walk, member admission, participant, description and map tracing migrations. Check rollback on all limits, same/different author layers, private/shared photos, unauthorized callers and competing combines. No live data should be used for testing.
2. Apply the migration through the normal process. It adds only an empty access table and a function; it does not run a combine.
3. Configure the server-only `WALK_COMBINE_USER_ID` to Lena's verified account UUID, and add that same UUID to `public.temporary_walk_combine_access` using the database administrator. Do not use email addresses or publish the setting in a `NEXT_PUBLIC_` variable. Both gates are required; the database gate also protects direct RPC calls.
4. Confirm the control is absent for every other account, and that only two finished, owned walks can be selected.

## Remove later

Remove `WALK_COMBINE_USER_ID` and revoke Lena's row in the temporary access table. The UI disappears and both API and direct database calls are disabled. Already combined walks remain usable. The UI is isolated in `components/walk-combine.tsx`; remove its import/render in `walk-editor.tsx` when permanently retiring it. Do not delete any walks, photographs, files or tracing layers during retirement.

No database setup has been applied or message sent to Philipp by the local coding session.
