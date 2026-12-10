-- ---------------------------------------------------------------------------
-- Company logo storage (Ahmed Phase 2, task 2.2). PROPOSED, NOT APPLIED.
--
-- `companies.logo_url` exists, but there is no bucket for a logo to live in.
-- Only Aamir applies migrations to the live project, so this file sits here
-- until he reviews it. The upload UI is deliberately not shipped yet: without
-- the bucket an upload would fail at runtime, which is a dead control.
--
-- A logo is a public marketing asset: unlike a CV, it is meant to be seen on
-- public job listings, so the bucket is public for reads. Writes are confined
-- to the caller's own company folder using the existing `owns_company(uuid)`
-- helper — no new database function is introduced.
--
-- Path convention: {company_id}/{uuid}.{ext}, where {company_id} is the first
-- folder. An employer can only write inside a folder for a company they belong
-- to. SVG is excluded because it can carry scripts; PDF and documents belong
-- in the private `resumes` bucket, not here.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'company_logos',
  'company_logos',
  true,
  2097152, -- 2 MiB; a logo should be far smaller
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy company_logos_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'company_logos');

create policy company_logos_employer_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'company_logos'
    and public.owns_company(((storage.foldername(name))[1])::uuid)
  );

create policy company_logos_employer_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'company_logos'
    and public.owns_company(((storage.foldername(name))[1])::uuid)
  )
  with check (
    bucket_id = 'company_logos'
    and public.owns_company(((storage.foldername(name))[1])::uuid)
  );

create policy company_logos_employer_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'company_logos'
    and public.owns_company(((storage.foldername(name))[1])::uuid)
  );

create policy company_logos_admin_all on storage.objects
  for all to authenticated
  using (bucket_id = 'company_logos' and public.is_admin())
  with check (bucket_id = 'company_logos' and public.is_admin());
