# PDF references in Working notes

Prepared for Philipp. The live storage configuration has not been changed.

PDFs use the existing private `paper-references` bucket and existing entry attachment column. No new service or table is needed. Files remain protected by the current ownership and sheet-access rules. Existing image and video keys remain valid.

After reviewing `supabase/migrations/20261201000000_paper_pdf_references.sql`, apply it through the project's normal migration process. It adds `application/pdf` to the bucket's existing MIME allowlist and permits `.pdf` attachment keys in notes and collaborative entry edits. It does not delete or replace existing files or notes. The current bucket must allow files of at least 50 MB for the advertised PDF limit; the existing video setup already uses that limit.

Verify with a new sample PDF: add a reference to an existing accessible sheet, open its preview, and replace a reference through the entry editor. Check that a user without access to the sheet cannot read the document. Do not remove existing files or reset the bucket while testing.

Until this setup is applied, the local interface works but live PDF uploads may be rejected by storage or entry validation.
