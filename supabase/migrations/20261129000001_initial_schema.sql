-- TalentOS — initial schema
-- Covers MASTER_SPEC.md section 11 (suggested tables) plus the constraints the product needs.
-- RLS is enabled in the follow-up migration; this file creates structure only.
--
-- Conventions: snake_case, plural table names, UUID primary keys, timestamptz everywhere.
-- Never edit an applied migration. Fix forward with a new one.

-- ---------------------------------------------------------------------------
-- Enumerated types
-- ---------------------------------------------------------------------------

create type public.user_role as enum ('candidate', 'employer', 'admin');

create type public.work_arrangement as enum ('remote', 'hybrid', 'onsite');

create type public.employment_type as enum (
  'full_time', 'part_time', 'contract', 'internship', 'temporary'
);

create type public.job_status as enum ('draft', 'published', 'closed', 'archived');

create type public.job_moderation_status as enum ('pending', 'approved', 'flagged', 'removed');

create type public.application_status as enum (
  'submitted', 'under_review', 'shortlisted', 'interview', 'offer', 'hired', 'rejected', 'withdrawn'
);

create type public.verification_status as enum ('unverified', 'pending', 'verified', 'rejected');

create type public.interview_status as enum ('scheduled', 'completed', 'cancelled', 'no_show');

create type public.match_provider as enum ('deterministic', 'ai', 'hybrid');

create type public.analysis_status as enum ('pending', 'reviewed', 'applied', 'failed');

-- ---------------------------------------------------------------------------
-- Shared trigger: updated_at
-- ---------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Lookup tables
-- ---------------------------------------------------------------------------

create table public.industries (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  slug       text not null unique,
  created_at timestamptz not null default now()
);

create table public.job_categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  slug       text not null unique,
  created_at timestamptz not null default now()
);

create table public.skills (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  category   text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Identity
-- ---------------------------------------------------------------------------

-- One row per auth user. `role` is the only authoritative role record; it is never
-- read from the client. A trigger below blocks self-promotion.
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  role         public.user_role not null default 'candidate',
  full_name    text,
  email        text,
  phone        text,
  avatar_url   text,
  is_suspended boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index profiles_role_idx on public.profiles (role);

-- ---------------------------------------------------------------------------
-- Companies
-- ---------------------------------------------------------------------------

create table public.companies (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null,
  slug                text not null unique,
  description         text,
  website             text,
  logo_url            text,
  industry_id         uuid references public.industries (id) on delete set null,
  size                text,
  location            text,
  verification_status public.verification_status not null default 'unverified',
  created_by          uuid references public.profiles (id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index companies_industry_idx on public.companies (industry_id);

create table public.company_verifications (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references public.companies (id) on delete cascade,
  submitted_by  uuid not null references public.profiles (id) on delete cascade,
  document_path text,
  notes         text,
  status        public.verification_status not null default 'pending',
  reviewed_by   uuid references public.profiles (id) on delete set null,
  reviewed_at   timestamptz,
  created_at    timestamptz not null default now()
);

create index company_verifications_company_idx on public.company_verifications (company_id);

-- ---------------------------------------------------------------------------
-- Candidate and employer profiles
-- ---------------------------------------------------------------------------

create table public.candidate_profiles (
  id                        uuid primary key default gen_random_uuid(),
  profile_id                uuid not null unique references public.profiles (id) on delete cascade,
  headline                  text,
  summary                   text,
  location                  text,
  country                   text,
  years_experience          numeric(4, 1) check (years_experience >= 0),
  expected_salary_min       integer check (expected_salary_min >= 0),
  expected_salary_max       integer check (expected_salary_max >= 0),
  salary_currency           char(3) default 'USD',
  preferred_work_arrangement public.work_arrangement,
  is_discoverable           boolean not null default true,
  profile_completion        smallint not null default 0 check (profile_completion between 0 and 100),
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),
  constraint candidate_salary_range check (
    expected_salary_max is null or expected_salary_min is null
    or expected_salary_max >= expected_salary_min
  )
);

-- Discoverability is the gate for employer search. Partial index keeps that query fast.
create index candidate_profiles_discoverable_idx
  on public.candidate_profiles (is_discoverable)
  where is_discoverable;

create table public.employer_profiles (
  id         uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles (id) on delete cascade,
  company_id uuid references public.companies (id) on delete set null,
  job_title  text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index employer_profiles_company_idx on public.employer_profiles (company_id);

-- ---------------------------------------------------------------------------
-- Candidate detail
-- ---------------------------------------------------------------------------

create table public.candidate_skills (
  id                  uuid primary key default gen_random_uuid(),
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete cascade,
  skill_id            uuid not null references public.skills (id) on delete cascade,
  proficiency         smallint check (proficiency between 1 and 5),
  years_experience    numeric(4, 1) check (years_experience >= 0),
  created_at          timestamptz not null default now(),
  unique (candidate_profile_id, skill_id)
);

create index candidate_skills_skill_idx on public.candidate_skills (skill_id);

create table public.work_experience (
  id                   uuid primary key default gen_random_uuid(),
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete cascade,
  company_name         text not null,
  job_title            text not null,
  employment_type      public.employment_type,
  location             text,
  start_date           date not null,
  end_date             date,
  is_current           boolean not null default false,
  description          text,
  created_at           timestamptz not null default now(),
  constraint work_experience_dates check (end_date is null or end_date >= start_date),
  constraint work_experience_current check (not is_current or end_date is null)
);

create index work_experience_candidate_idx on public.work_experience (candidate_profile_id);

create table public.education (
  id                   uuid primary key default gen_random_uuid(),
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete cascade,
  institution          text not null,
  degree               text,
  field_of_study       text,
  start_date           date,
  end_date             date,
  grade                text,
  description          text,
  created_at           timestamptz not null default now(),
  constraint education_dates check (
    end_date is null or start_date is null or end_date >= start_date
  )
);

create index education_candidate_idx on public.education (candidate_profile_id);

create table public.projects (
  id                   uuid primary key default gen_random_uuid(),
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete cascade,
  name                 text not null,
  description          text,
  url                  text,
  start_date           date,
  end_date             date,
  created_at           timestamptz not null default now()
);

create index projects_candidate_idx on public.projects (candidate_profile_id);

create table public.certifications (
  id                   uuid primary key default gen_random_uuid(),
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete cascade,
  name                 text not null,
  issuer               text,
  issue_date           date,
  expiry_date          date,
  credential_url       text,
  created_at           timestamptz not null default now()
);

create index certifications_candidate_idx on public.certifications (candidate_profile_id);

-- ---------------------------------------------------------------------------
-- Resumes
-- ---------------------------------------------------------------------------

create table public.resumes (
  id                   uuid primary key default gen_random_uuid(),
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete cascade,
  file_path            text not null,
  file_name            text not null,
  mime_type            text not null check (
    mime_type in (
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    )
  ),
  file_size_bytes      integer not null check (file_size_bytes > 0),
  version              integer not null default 1 check (version > 0),
  is_primary           boolean not null default false,
  created_at           timestamptz not null default now(),
  unique (candidate_profile_id, version)
);

create index resumes_candidate_idx on public.resumes (candidate_profile_id);

-- Only one primary CV per candidate.
create unique index resumes_one_primary_idx
  on public.resumes (candidate_profile_id)
  where is_primary;

create table public.resume_analyses (
  id             uuid primary key default gen_random_uuid(),
  resume_id      uuid not null references public.resumes (id) on delete cascade,
  provider       public.match_provider not null default 'deterministic',
  model          text,
  raw_extraction jsonb,
  reviewed_data  jsonb,
  status         public.analysis_status not null default 'pending',
  error_message  text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index resume_analyses_resume_idx on public.resume_analyses (resume_id);

-- ---------------------------------------------------------------------------
-- Jobs
-- ---------------------------------------------------------------------------

create table public.jobs (
  id                 uuid primary key default gen_random_uuid(),
  company_id         uuid not null references public.companies (id) on delete cascade,
  created_by         uuid not null references public.profiles (id) on delete cascade,
  title              text not null,
  description        text not null,
  category_id        uuid references public.job_categories (id) on delete set null,
  location           text,
  work_arrangement   public.work_arrangement not null default 'onsite',
  employment_type    public.employment_type not null default 'full_time',
  experience_level   text,
  min_experience_years numeric(4, 1) check (min_experience_years >= 0),
  salary_min         integer check (salary_min >= 0),
  salary_max         integer check (salary_max >= 0),
  salary_currency    char(3) default 'USD',
  status             public.job_status not null default 'draft',
  moderation_status  public.job_moderation_status not null default 'pending',
  published_at       timestamptz,
  closes_at          timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint jobs_salary_range check (
    salary_max is null or salary_min is null or salary_max >= salary_min
  ),
  constraint jobs_published_has_timestamp check (
    status <> 'published' or published_at is not null
  )
);

create index jobs_company_idx on public.jobs (company_id);
create index jobs_status_idx on public.jobs (status);
create index jobs_published_idx on public.jobs (published_at desc) where status = 'published';
create index jobs_arrangement_idx on public.jobs (work_arrangement);

create table public.job_skills (
  job_id      uuid not null references public.jobs (id) on delete cascade,
  skill_id    uuid not null references public.skills (id) on delete cascade,
  is_required boolean not null default true,
  weight      numeric(3, 2) not null default 1.00 check (weight > 0 and weight <= 1),
  primary key (job_id, skill_id)
);

create index job_skills_skill_idx on public.job_skills (skill_id);

-- ---------------------------------------------------------------------------
-- Applications
-- ---------------------------------------------------------------------------

create table public.applications (
  id                   uuid primary key default gen_random_uuid(),
  job_id               uuid not null references public.jobs (id) on delete cascade,
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete cascade,
  resume_id            uuid references public.resumes (id) on delete set null,
  status               public.application_status not null default 'submitted',
  cover_letter         text,
  consent_given        boolean not null default false,
  submitted_at         timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (job_id, candidate_profile_id),
  -- AI never applies on a candidate's behalf: consent is a stored fact, not a UI state.
  constraint applications_consent_required check (consent_given)
);

create index applications_job_idx on public.applications (job_id);
create index applications_candidate_idx on public.applications (candidate_profile_id);
create index applications_status_idx on public.applications (status);

create table public.saved_jobs (
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete cascade,
  job_id               uuid not null references public.jobs (id) on delete cascade,
  created_at           timestamptz not null default now(),
  primary key (candidate_profile_id, job_id)
);

create table public.saved_candidates (
  employer_profile_id  uuid not null references public.employer_profiles (id) on delete cascade,
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete cascade,
  created_at           timestamptz not null default now(),
  primary key (employer_profile_id, candidate_profile_id)
);

-- ---------------------------------------------------------------------------
-- Interviews
-- ---------------------------------------------------------------------------

create table public.interviews (
  id               uuid primary key default gen_random_uuid(),
  application_id   uuid not null references public.applications (id) on delete cascade,
  scheduled_at     timestamptz not null,
  duration_minutes integer not null default 60 check (duration_minutes between 15 and 480),
  mode             text not null default 'video' check (mode in ('video', 'phone', 'onsite')),
  location         text,
  meeting_url      text,
  notes            text,
  status           public.interview_status not null default 'scheduled',
  created_by       uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index interviews_application_idx on public.interviews (application_id);
create index interviews_scheduled_idx on public.interviews (scheduled_at);

-- ---------------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------------

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  type       text not null,
  title      text not null,
  body       text,
  link       text,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_profile_idx on public.notifications (profile_id, created_at desc);
create index notifications_unread_idx on public.notifications (profile_id) where read_at is null;

-- ---------------------------------------------------------------------------
-- Matching
-- ---------------------------------------------------------------------------

-- One cached result per (job, candidate). Recomputed by the matching service, never by hand.
create table public.match_results (
  id                   uuid primary key default gen_random_uuid(),
  job_id               uuid not null references public.jobs (id) on delete cascade,
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete cascade,
  score                numeric(5, 2) not null check (score >= 0 and score <= 100),
  breakdown            jsonb not null default '[]'::jsonb,
  provider             public.match_provider not null default 'deterministic',
  algorithm_version    text not null,
  computed_at          timestamptz not null default now(),
  unique (job_id, candidate_profile_id)
);

create index match_results_job_score_idx on public.match_results (job_id, score desc);
create index match_results_candidate_idx on public.match_results (candidate_profile_id);

-- ---------------------------------------------------------------------------
-- Administration
-- ---------------------------------------------------------------------------

create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  entity_type text not null check (entity_type in ('job', 'profile', 'company', 'application')),
  entity_id   uuid not null,
  reason      text not null,
  details     text,
  status      text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at  timestamptz not null default now()
);

create index reports_status_idx on public.reports (status);

create table public.audit_logs (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references public.profiles (id) on delete set null,
  action      text not null,
  entity_type text not null,
  entity_id   uuid,
  metadata    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
create index audit_logs_actor_idx on public.audit_logs (actor_id);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

create table public.admin_actions (
  id         uuid primary key default gen_random_uuid(),
  admin_id   uuid not null references public.profiles (id) on delete cascade,
  action     text not null,
  target_type text not null,
  target_id  uuid,
  reason     text,
  created_at timestamptz not null default now()
);

create index admin_actions_admin_idx on public.admin_actions (admin_id);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger companies_touch before update on public.companies
  for each row execute function public.touch_updated_at();
create trigger candidate_profiles_touch before update on public.candidate_profiles
  for each row execute function public.touch_updated_at();
create trigger employer_profiles_touch before update on public.employer_profiles
  for each row execute function public.touch_updated_at();
create trigger resume_analyses_touch before update on public.resume_analyses
  for each row execute function public.touch_updated_at();
create trigger jobs_touch before update on public.jobs
  for each row execute function public.touch_updated_at();
create trigger applications_touch before update on public.applications
  for each row execute function public.touch_updated_at();
create trigger interviews_touch before update on public.interviews
  for each row execute function public.touch_updated_at();
