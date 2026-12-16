# Working notes assigned to walks — for Philipp

Prepared only; no migration has been applied or existing data changed.

Review and test `20261207000000_paper_walks.sql`, then apply it through the normal migration process. It adds a companion table for each sheet's optional walk assignment. Existing papers, entries, photographs, files and positions remain intact. The member-admission and Working notes/walk tables must already be installed. The optional temporary combine function, if installed, is extended to move paper associations to the retained walk within its transaction. It remains protected by its existing account gates.

Only admitted members who can access both the paper and the walk can read or change an association. Linking a private walk to a shared paper does not grant anyone access to that walk; its link is visible only to people already entitled to see both. Removing a walk clears its link without removing the paper. No deletion permission is added on the companion table.

Verify assignments on the Messages sheet and ordinary papers, reassignment and removal of an association, and filters for a specific walk, any linked walk and no walk. Test inaccessible walks/papers and signed-out or pending accounts. Test the optional combine function in a disposable database if enabled, including rollback. No live records should be combined as part of routine setup checks.

The interface remains usable without setup; assignment controls explain that setup is needed. Existing tag and paper filters keep working. No notification has been sent to Philipp from this local session.
