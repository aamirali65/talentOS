-- ---------------------------------------------------------------------------
-- Company logo storage (Ahmed Phase 2, task 2.2), proposed by Ahmed, reviewed
-- and applied by Aamir on 2026-12-11 against `ejfygjaiubomcqsuatae`.
--
-- `companies.logo_url` existed, but there was no bucket for a logo to live in,
-- so the upload control was deliberately not shipped.
--
-- A logo is a public marketing asset: unlike a CV, it is meant to be seen on
-- public job listings, so the bucket is public for reads. Writes are confined
-- to the caller's own company folder using the existing `owns_company(uuid)`
-- helper - no new database function is introduced.
--
-- Path convention: {company_id}/{uuid}.{ext}, where {company_id} is the first
-- folder. SVG is excluded because it can carry scripts; PDF and documents
-- belong in the private `resumes` bucket, not here.
--
-- One change from the proposal: the folder is cast to uuid only when it looks
-- like a uuid. A hand-made upload to `not-a-uuid/logo.png` is refused by the
-- policy instead of failing the whole statement with a cast error (22P02),
-- which would have made a bad path look like a server fault.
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

drop policy if exists company_logos_public_read on storage.objects;
create policy company_logos_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'company_logos');

drop policy if exists company_logos_employer_insert on storage.objects;
create policy company_logos_employer_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'company_logos'
    and public.owns_company(
      case
        when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          then ((storage.foldername(name))[1])::uuid
        else null
      end
    )
  );

drop policy if exists company_logos_employer_update on storage.objects;
create policy company_logos_employer_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'company_logos'
    and public.owns_company(
      case
        when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          then ((storage.foldername(name))[1])::uuid
        else null
      end
    )
  )
  with check (
    bucket_id = 'company_logos'
    and public.owns_company(
      case
        when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          then ((storage.foldername(name))[1])::uuid
        else null
      end
    )
  );

drop policy if exists company_logos_employer_delete on storage.objects;
create policy company_logos_employer_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'company_logos'
    and public.owns_company(
      case
        when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          then ((storage.foldername(name))[1])::uuid
        else null
      end
    )
  );

drop policy if exists company_logos_admin_all on storage.objects;
create policy company_logos_admin_all on storage.objects
  for all to authenticated
  using (bucket_id = 'company_logos' and public.is_admin())
  with check (bucket_id = 'company_logos' and public.is_admin());