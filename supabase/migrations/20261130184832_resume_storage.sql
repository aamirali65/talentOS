-- Applied 2026-11-30 as version 20261130184832 (MCP `apply_migration`,
-- name `resume_storage`). Verified afterwards: the bucket is private, 5 MiB,
-- PDF + DOCX only, both `resumes_objects_*` policies exist on storage.objects,
-- and RLS is enabled there.
--
-- CV files have a home. `resumes` and `resume_analyses` already existed; only
-- the storage layer was missing (docs/DATABASE_DESIGN.md section 13).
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