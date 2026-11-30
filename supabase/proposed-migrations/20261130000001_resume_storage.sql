-- PROPOSED, NOT APPLIED.
--
-- CV files need a private bucket before task 3.5 can upload anything. The
-- `resumes` and `resume_analyses` tables and their policies already exist; only
-- the storage layer is missing (docs/DATABASE_DESIGN.md section 13 records "No
-- storage buckets" as a known gap).
--
-- Approval required before applying: this is DDL on the `storage` schema. Apply
-- with the MCP `apply_migration` tool, then copy this file into
-- supabase/migrations/ with the version stamp the tool assigned, the same way
-- the earlier migrations were recorded.
--
-- Path convention: `{auth.uid()}/{uuid}.{ext}`. auth.uid() equals
-- candidate_profiles.id, so a candidate can only write inside their own folder
-- and the resumes row points at `file_path` inside it.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes',
  'resumes',
  false,
  5242880, -- 5 MiB
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- A candidate reads and writes only files under their own uid folder.
create policy resumes_objects_owner_all on storage.objects
  for all to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Admins can moderate files, mirroring resumes_admin_all on the metadata table.
create policy resumes_objects_admin_all on storage.objects
  for all to authenticated
  using (bucket_id = 'resumes' and (select public.is_admin()))
  with check (bucket_id = 'resumes' and (select public.is_admin()));