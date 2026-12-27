import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowRight,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Pencil,
  Phone,
} from "lucide-react";
import { ProfileForm } from "@/features/candidate/profile/components/profile-form";
import { CompletionSectionList } from "@/features/candidate/profile/components/completion-list";
import { VisibilityCard } from "@/features/candidate/profile/components/visibility-card";
import type {
  ProfileValues,
  WorkArrangement,
} from "@/features/candidate/profile/validation";
import { computeCompletion } from "@/features/candidate/profile/completion";
import { readCompletionInput } from "@/features/candidate/profile/completion-query";
import {
  normaliseSkillRows,
  type CandidateSkillRow,
} from "@/features/candidate/skills/rows";
import { formatMonthYear } from "@/lib/dates";
import { EMPLOYMENT_LABEL, type EmploymentType } from "@/lib/jobs/discovery";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Profile — TalentOS",
  description:
    "Your candidate profile in CV form: personal details, summary, experience, education, skills, projects and certifications.",
};

// A blocking route: the page is the user's own row, so there is nothing to
// prerender. Documented opt-out, paired with `connection()` below.
export const instant = false;

const CARD = "rounded-lg border border-line bg-surface shadow-raised";

type ExperienceRow = {
  id: string;
  company_name: string;
  job_title: string;
  employment_type: string | null;
  location: string | null;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  description: string | null;
};

type EducationRow = {
  id: string;
  institution: string;
  degree: string | null;
  field_of_study: string | null;
  start_date: string | null;
  end_date: string | null;
  grade: string | null;
  description: string | null;
};

type ProjectRow = {
  id: string;
  name: string;
  description: string | null;
  url: string | null;
  start_date: string | null;
  end_date: string | null;
};

type CertificationRow = {
  id: string;
  name: string;
  issuer: string | null;
  issue_date: string | null;
  expiry_date: string | null;
  credential_url: string | null;
};

function dateRange(start: string | null, end: string | null, isCurrent = false): string {
  const left = start ? formatMonthYear(start) : null;
  const right = isCurrent ? "Present" : end ? formatMonthYear(end) : null;
  if (left && right) return `${left} – ${right}`;
  return left ?? right ?? "";
}

function EmptySection({ children }: { children: ReactNode }) {
  return <p className="text-sm text-ink-secondary">{children}</p>;
}

function CvSection({
  folio,
  title,
  editHref,
  editLabel,
  children,
}: {
  folio: string;
  title: string;
  editHref: string;
  editLabel: string;
  children: ReactNode;
}) {
  return (
    <section className="border-l-2 border-line pl-4 sm:pl-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-ink-muted">{folio}</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-ink">{title}</h2>
        </div>
        <Link
          href={editHref}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-ink-secondary transition-colors duration-150 ease-standard hover:bg-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <Pencil aria-hidden className="size-3.5" />
          Edit
          <span className="sr-only"> {editLabel.replace(/^Edit\s+/i, "")}</span>
        </Link>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default async function ProfilePage() {
  // Session-dependent page: declare the read so Next does not try to prerender
  // a signed-out shell for it.
  await connection();

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=%2Fprofile");

  const [{ data: profile }, { data: candidate }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, email, phone, role")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("candidate_profiles")
      .select(
        "id, headline, summary, location, country, years_experience, preferred_work_arrangement, expected_salary_min, expected_salary_max, salary_currency, is_discoverable",
      )
      .eq("profile_id", user.id)
      .maybeSingle(),
  ]);

  // Pages and layouts render in parallel, so this page can run before the
  // layout redirects a non-candidate away. Decide by role rather than throwing.
  if (!profile) throw new Error("Could not load your profile.");
  if (profile.role !== "candidate") redirect("/");

  // A candidate always has this row: the signup trigger creates it. A missing
  // row means something is broken, not something the user can fix with a form.
  if (!candidate) throw new Error("Could not load your profile.");

  const [
    completion,
    { data: experienceData },
    { data: educationData },
    { data: skillData },
    { data: projectData },
    { data: certificationData },
  ] = await Promise.all([
    readCompletionInput(supabase, { userId: user.id, candidateId: candidate.id }).then(
      computeCompletion,
    ),
    supabase
      .from("work_experience")
      .select(
        "id, company_name, job_title, employment_type, location, start_date, end_date, is_current, description",
      )
      .eq("candidate_profile_id", candidate.id)
      .order("is_current", { ascending: false })
      .order("start_date", { ascending: false }),
    supabase
      .from("education")
      .select(
        "id, institution, degree, field_of_study, start_date, end_date, grade, description",
      )
      .eq("candidate_profile_id", candidate.id)
      .order("start_date", { ascending: false, nullsFirst: false }),
    supabase
      .from("candidate_skills")
      .select(
        "id, skill_id, proficiency, years_experience, skill:skills(id, name, category)",
      )
      .eq("candidate_profile_id", candidate.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("projects")
      .select("id, name, description, url, start_date, end_date")
      .eq("candidate_profile_id", candidate.id)
      .order("start_date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("certifications")
      .select("id, name, issuer, issue_date, expiry_date, credential_url")
      .eq("candidate_profile_id", candidate.id)
      .order("issue_date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false }),
  ]);

  const experience = (experienceData ?? []) as ExperienceRow[];
  const education = (educationData ?? []) as EducationRow[];
  const skills = normaliseSkillRows((skillData ?? []) as CandidateSkillRow[]);
  const projects = (projectData ?? []) as ProjectRow[];
  const certifications = (certificationData ?? []) as CertificationRow[];

  const defaults: ProfileValues = {
    fullName: profile.full_name ?? "",
    phone: profile.phone ?? null,
    headline: candidate.headline ?? null,
    summary: candidate.summary ?? null,
    location: candidate.location ?? null,
    country: candidate.country ?? null,
    // numeric columns can arrive as a string from PostgREST; normalise here so
    // the form and the validator only ever see a number or null.
    yearsExperience:
      candidate.years_experience === null ? null : Number(candidate.years_experience),
    workArrangement:
      (candidate.preferred_work_arrangement as WorkArrangement | null) ?? null,
    salaryMin: candidate.expected_salary_min ?? null,
    salaryMax: candidate.expected_salary_max ?? null,
    currency: (candidate.salary_currency ?? "USD").trim(),
  };

  const displayName = profile.full_name?.trim() || "Your name";
  const email = profile.email ?? user.email ?? "";
  const locationLine = [candidate.location, candidate.country].filter(Boolean).join(", ");
  const contactItems: Array<{ icon: typeof Mail; text: string }> = [];
  if (email) contactItems.push({ icon: Mail, text: email });
  if (profile.phone) contactItems.push({ icon: Phone, text: profile.phone });
  if (locationLine) contactItems.push({ icon: MapPin, text: locationLine });

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight text-ink">Profile</h1>
          <p className="text-base text-ink-secondary">
            Your CV-style profile. Employers read this, and every section is editable.
          </p>
        </div>
        <Link
          href="/profile/cv"
          className="inline-flex h-9 items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <FileText aria-hidden className="size-4" />
          CV and analysis
        </Link>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <article className={`${CARD} overflow-hidden`} aria-label="CV preview">
          <header className="border-b border-line p-6 sm:p-10">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="font-mono text-xs text-ink-muted">Profile document</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                  {displayName}
                </p>
                {candidate.headline ? (
                  <p className="mt-1 text-base font-medium text-ink-secondary">
                    {candidate.headline}
                  </p>
                ) : (
                  <p className="mt-1 text-sm text-ink-muted">
                    No headline yet. Add one in Edit details.
                  </p>
                )}
                {contactItems.length > 0 ? (
                  <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-secondary">
                    {contactItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <li key={item.text} className="inline-flex items-center gap-1.5">
                          <Icon aria-hidden className="size-4 shrink-0 text-ink-muted" />
                          <span>{item.text}</span>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
              <Link
                href="#edit-details"
                className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <Pencil aria-hidden className="size-4" />
                Edit details
              </Link>
            </div>
          </header>

          <div className="flex flex-col gap-8 p-6 sm:p-10">
            <CvSection
              folio="01"
              title="Summary"
              editHref="#edit-details"
              editLabel="Edit summary"
            >
              {candidate.summary ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink-secondary sm:text-base">
                  {candidate.summary}
                </p>
              ) : (
                <EmptySection>
                  No summary yet. Use Edit to add a short professional summary.
                </EmptySection>
              )}
            </CvSection>

            <CvSection
              folio="02"
              title="Work experience"
              editHref="/profile/experience"
              editLabel="Edit work experience"
            >
              {experience.length > 0 ? (
                <ul className="flex flex-col gap-5">
                  {experience.map((job) => {
                    const meta = [
                      job.company_name,
                      job.location,
                      job.employment_type
                        ? (EMPLOYMENT_LABEL[job.employment_type as EmploymentType] ??
                          job.employment_type)
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ");
                    const range = dateRange(job.start_date, job.end_date, job.is_current);
                    return (
                      <li key={job.id}>
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                          <h3 className="text-base font-semibold text-ink">
                            {job.job_title}
                          </h3>
                          {range ? (
                            <p className="font-mono text-xs text-ink-muted">{range}</p>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-sm text-ink-secondary">{meta}</p>
                        {job.description ? (
                          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                            {job.description}
                          </p>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptySection>
                  No work experience yet. Use Edit to add your roles.
                </EmptySection>
              )}
            </CvSection>

            <CvSection
              folio="03"
              title="Education"
              editHref="/profile/education"
              editLabel="Edit education"
            >
              {education.length > 0 ? (
                <ul className="flex flex-col gap-5">
                  {education.map((entry) => {
                    const range = dateRange(entry.start_date, entry.end_date);
                    const title = entry.degree?.trim() || entry.institution;
                    const meta = [
                      entry.degree?.trim() ? entry.institution : null,
                      entry.field_of_study,
                      entry.grade,
                    ]
                      .filter(Boolean)
                      .join(" · ");
                    return (
                      <li key={entry.id}>
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                          <h3 className="text-base font-semibold text-ink">{title}</h3>
                          {range ? (
                            <p className="font-mono text-xs text-ink-muted">{range}</p>
                          ) : null}
                        </div>
                        {meta ? (
                          <p className="mt-0.5 text-sm text-ink-secondary">{meta}</p>
                        ) : null}
                        {entry.description ? (
                          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                            {entry.description}
                          </p>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptySection>
                  No education yet. Use Edit to add your qualifications.
                </EmptySection>
              )}
            </CvSection>

            <CvSection
              folio="04"
              title="Skills"
              editHref="/profile/skills"
              editLabel="Edit skills"
            >
              {skills.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <li
                      key={skill.id}
                      className="rounded-full border border-line bg-sunken px-3 py-1 text-sm font-medium text-ink"
                    >
                      {skill.name}
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptySection>
                  No skills yet. Use Edit to add the tools and strengths you use at work.
                </EmptySection>
              )}
            </CvSection>

            <CvSection
              folio="05"
              title="Projects"
              editHref="/profile/projects"
              editLabel="Edit projects"
            >
              {projects.length > 0 ? (
                <ul className="flex flex-col gap-5">
                  {projects.map((project) => {
                    const range = dateRange(project.start_date, project.end_date);
                    return (
                      <li key={project.id}>
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                          <h3 className="text-base font-semibold text-ink">
                            {project.url ? (
                              <a
                                href={project.url}
                                rel="nofollow noopener noreferrer"
                                target="_blank"
                                className="inline-flex items-center gap-1.5 rounded underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                              >
                                {project.name}
                                <ExternalLink
                                  aria-hidden
                                  className="size-3.5 text-ink-muted"
                                />
                              </a>
                            ) : (
                              project.name
                            )}
                          </h3>
                          {range ? (
                            <p className="font-mono text-xs text-ink-muted">{range}</p>
                          ) : null}
                        </div>
                        {project.description ? (
                          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                            {project.description}
                          </p>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptySection>
                  No projects yet. Use Edit to add work you built or led.
                </EmptySection>
              )}
            </CvSection>

            <CvSection
              folio="06"
              title="Certifications"
              editHref="/profile/certifications"
              editLabel="Edit certifications"
            >
              {certifications.length > 0 ? (
                <ul className="flex flex-col gap-5">
                  {certifications.map((certification) => {
                    const dates = [
                      certification.issue_date
                        ? `Issued ${formatMonthYear(certification.issue_date)}`
                        : null,
                      certification.expiry_date
                        ? `Expires ${formatMonthYear(certification.expiry_date)}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ");
                    return (
                      <li key={certification.id}>
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                          <h3 className="text-base font-semibold text-ink">
                            {certification.name}
                          </h3>
                          {dates ? (
                            <p className="font-mono text-xs text-ink-muted">{dates}</p>
                          ) : null}
                        </div>
                        {certification.issuer ? (
                          <p className="mt-0.5 text-sm text-ink-secondary">
                            {certification.issuer}
                          </p>
                        ) : null}
                        {certification.credential_url ? (
                          <a
                            href={certification.credential_url}
                            rel="nofollow noopener noreferrer"
                            target="_blank"
                            className="mt-1 inline-flex items-center gap-1.5 rounded text-sm font-medium text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                          >
                            View credential
                            <ExternalLink aria-hidden className="size-3.5" />
                          </a>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptySection>
                  No certifications yet. Use Edit to add certificates an employer can
                  check.
                </EmptySection>
              )}
            </CvSection>
          </div>
        </article>

        <aside className="flex flex-col gap-5">
          <section className={CARD} aria-labelledby="completion-heading">
            <div className="flex items-start justify-between gap-4 p-5">
              <div>
                <h2 id="completion-heading" className="text-base font-semibold text-ink">
                  Profile completion
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  {completion.complete
                    ? "Every required section is filled in."
                    : completion.nextStep
                      ? `Next: ${completion.nextStep.hint.toLowerCase()}.`
                      : ""}
                </p>
              </div>
              <p className="text-2xl font-semibold tabular-nums text-ink">
                {completion.score}%
              </p>
            </div>

            <div className="px-5">
              <div
                className="h-1.5 w-full overflow-hidden rounded-full bg-sunken"
                role="progressbar"
                aria-label="Profile completion"
                aria-valuenow={completion.score}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-brand"
                  style={{ width: `${completion.score}%` }}
                />
              </div>
            </div>

            <div className="p-5">
              <p className="text-sm font-medium text-ink">What is counted</p>
              <div className="mt-2">
                <CompletionSectionList sections={completion.sections} />
              </div>
            </div>
          </section>

          <VisibilityCard discoverable={candidate.is_discoverable} />

          <section className={CARD} aria-labelledby="cv-file-heading">
            <div className="p-5">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-md bg-sunken text-ink-secondary">
                  <FileText aria-hidden className="size-4" />
                </span>
                <div>
                  <h2 id="cv-file-heading" className="text-base font-semibold text-ink">
                    CV file
                  </h2>
                  <p className="mt-1 text-sm text-ink-secondary">
                    Upload a new CV, review what we read, or choose an older version.
                  </p>
                </div>
              </div>
              <Link
                href="/profile/cv"
                className="mt-4 inline-flex h-9 items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Manage CV
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          </section>
        </aside>
      </div>

      <section
        id="edit-details"
        aria-labelledby="edit-details-title"
        className={`${CARD} mt-8 scroll-mt-24 p-5 sm:p-8`}
      >
        <div className="mb-6 flex flex-col gap-1">
          <p className="font-mono text-xs text-ink-muted">Details</p>
          <h2
            id="edit-details-title"
            className="text-xl font-semibold tracking-tight text-ink"
          >
            Edit profile details
          </h2>
          <p className="text-sm text-ink-secondary">
            Name, contact details, headline, summary, location and matching preferences.
          </p>
        </div>
        <ProfileForm defaults={defaults} email={email} />
      </section>
    </div>
  );
}
