import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowRight, Check, FileText, Search, ShieldCheck, Sparkles } from "lucide-react";
import { GuestControls, SessionNavSlot } from "@/components/shared/session-nav";
import { AosInit } from "@/components/shared/aos-init";
import { getCandidateCompletion } from "@/features/candidate/profile/completion-query";
import { getSessionProfile, type SessionProfile } from "@/lib/auth/session-profile";

const AUDIENCES = [
  {
    id: "candidates",
    icon: FileText,
    eyebrow: "For candidates",
    title: "One profile. The right roles. A reason for every match.",
    copy: "Put your experience in once, keep it yours, and let employers see the person behind the CV.",
    points: [
      "A profile you control, built from your CV",
      "Roles ranked with an explanation, not a black box",
      "Apply yourself, or review the ones worth your time",
    ],
    cta: "Create a candidate account",
  },
  {
    id: "employers",
    icon: Search,
    eyebrow: "For employers",
    title: "Describe the role. See who fits, and why.",
    copy: "Bring the requirements as text or a document. TalentOS turns them into a shortlist you can defend.",
    points: [
      "Requirements from a brief or an uploaded document",
      "Candidates matched to the role, with the reasoning shown",
      "Review, message and interview from one place",
    ],
    cta: "Create an employer account",
  },
] as const;

const STEPS = [
  {
    title: "Tell us who you are",
    copy: "Candidate or employer. One choice decides the workspace you get.",
  },
  {
    title: "Bring your CV or your brief",
    copy: "A CV becomes a profile. A role brief becomes a shortlist.",
  },
  {
    title: "Match, review, decide",
    copy: "Every match carries its reasoning, so the decision is yours.",
  },
] as const;

function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-5xl px-4 sm:px-6">
      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_40px_90px_-50px_rgba(21,10,5,0.6)]">
        <div className="flex items-center gap-2 border-b border-line bg-sunken px-4 py-3">
          <span className="size-2.5 rounded-full bg-burnt" aria-hidden />
          <span className="size-2.5 rounded-full bg-coral" aria-hidden />
          <span className="size-2.5 rounded-full bg-warm-gray/60" aria-hidden />
          <span className="ml-3 text-xs text-ink-secondary">TalentOS — Profile</span>
        </div>

        <div className="grid md:grid-cols-[180px_1fr]">
          <div className="hidden flex-col gap-1 border-r border-line bg-sunken/50 p-4 md:flex">
            <span className="rounded-md bg-brand-soft px-3 py-2 text-sm font-medium text-ink">
              Profile
            </span>
            <span className="px-3 py-2 text-sm text-ink-secondary">Work experience</span>
            <span className="px-3 py-2 text-sm text-ink-secondary">Education</span>
            <span className="px-3 py-2 text-sm text-ink-secondary">Saved jobs</span>
          </div>

          <div className="p-5 text-left sm:p-8">
            <p className="text-xs font-medium text-ink-muted">Candidate profile</p>
            <h3 className="mt-1 text-xl font-semibold tracking-tight text-ink">
              What an employer sees
            </h3>

            <div className="mt-5 overflow-hidden rounded-xl border border-line">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <span className="text-sm font-medium text-ink">Work experience</span>
                <span className="text-xs text-ink-muted">Most recent first</span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-sm font-medium text-ink">Education</span>
                <span className="text-xs text-ink-muted">School, degree, result</span>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-ink-secondary">Headline</span>
                <span className="flex h-9 items-center rounded-md border border-line-strong px-3 text-sm text-ink-muted">
                  One line about the work you do
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-ink-secondary">Location</span>
                <span className="flex h-9 items-center rounded-md border border-line-strong px-3 text-sm text-ink-muted">
                  City, or Remote
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-lg bg-brand-soft px-3 py-2">
              <Sparkles aria-hidden className="size-4 text-brand" />
              <span className="text-xs text-ink-secondary">
                Every match explains the reason behind it.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const HERO_BADGE =
  "inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-hero-ink";
const HERO_SUB =
  "mt-6 max-w-xl text-base leading-relaxed text-hero-ink-muted text-pretty sm:text-lg";
const HERO_ACTIONS =
  "mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row";
const HERO_PRIMARY =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-espresso px-6 text-sm font-semibold text-white transition-colors duration-150 ease-standard hover:bg-espresso/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const HERO_SECONDARY =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-espresso transition-colors duration-150 ease-standard hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

function firstName(session: SessionProfile): string {
  const name = session.fullName?.trim();
  if (name) return name.split(/\s+/)[0];
  return session.email.split("@")[0] || "there";
}

function CompletionMeter({ value }: { value: number }) {
  return (
    <div className="mt-7 w-full max-w-sm">
      <div className="flex items-baseline justify-between text-xs text-hero-ink-muted">
        <span>Profile completion</span>
        <span className="font-semibold text-hero-ink">{value}%</span>
      </div>
      <div
        className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/20"
        role="progressbar"
        aria-label="Profile completion"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full rounded-full bg-white" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

/** The prerendered hero: what a guest sees, and the fallback while the session streams. */
function GuestHero() {
  return (
    <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center px-6 pt-16 pb-12 text-center sm:pt-24">
      <p className={HERO_BADGE}>
        <Sparkles aria-hidden className="size-3.5 text-coral" />
        AI-assisted hiring, without the guesswork
      </p>

      <h1 className="hero-title mt-6 max-w-3xl text-balance">
        Hire better. Get hired faster.
      </h1>

      <p className={HERO_SUB}>
        One profile for candidates. One workspace for employers. A clear reason behind
        every match, so both sides know why.
      </p>

      <div className={HERO_ACTIONS}>
        <Link href="/signup" className={HERO_PRIMARY}>
          Get started
          <ArrowRight aria-hidden className="size-4" />
        </Link>
        <Link href="/login" className={HERO_SECONDARY}>
          Sign in
        </Link>
      </div>

      <p className="mt-5 inline-flex items-center gap-2 text-xs text-hero-ink-muted">
        <ShieldCheck aria-hidden className="size-3.5" />
        Your profile stays yours. You decide what employers see.
      </p>
    </div>
  );
}

function CandidateHero({
  session,
  completion,
}: {
  session: SessionProfile;
  completion: number | null;
}) {
  return (
    <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center px-6 pt-16 pb-12 text-center sm:pt-24">
      <p className={HERO_BADGE}>
        <Sparkles aria-hidden className="size-3.5 text-coral" />
        Your workspace
      </p>

      <h1 className="hero-title mt-6 max-w-3xl text-balance">
        Welcome back, {firstName(session)}.
      </h1>

      <p className={HERO_SUB}>
        {completion === null
          ? "Your candidate profile is being set up."
          : completion === 0
            ? "Your profile is waiting for its first section."
            : `Your profile is ${completion}% complete, counted from the fields you have filled in.`}
      </p>

      {completion === null ? null : <CompletionMeter value={completion} />}

      <div className={HERO_ACTIONS}>
        <Link href="/profile" className={HERO_PRIMARY}>
          Complete your profile
          <ArrowRight aria-hidden className="size-4" />
        </Link>
        <Link href="/dashboard" className={HERO_SECONDARY}>
          Open your dashboard
        </Link>
      </div>
    </div>
  );
}

function EmployerHero({ session }: { session: SessionProfile }) {
  return (
    <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center px-6 pt-16 pb-12 text-center sm:pt-24">
      <p className={HERO_BADGE}>
        <Search aria-hidden className="size-3.5 text-coral" />
        Employer workspace
      </p>

      <h1 className="hero-title mt-6 max-w-3xl text-balance">
        Welcome back, {firstName(session)}.
      </h1>

      <p className={HERO_SUB}>
        {session.companyName
          ? `You are signed in for ${session.companyName}.`
          : "You are signed in as an employer."}{" "}
        Job posting, candidate shortlists and interview scheduling are the next parts of
        the workspace to open.
      </p>

      <p className="mt-8 text-sm text-hero-ink-muted">
        Sign out at any time from the account menu above.
      </p>
    </div>
  );
}

function AdminHero({ session }: { session: SessionProfile }) {
  return (
    <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center px-6 pt-16 pb-12 text-center sm:pt-24">
      <p className={HERO_BADGE}>
        <ShieldCheck aria-hidden className="size-3.5 text-coral" />
        Administration
      </p>

      <h1 className="hero-title mt-6 max-w-3xl text-balance">
        Welcome back, {firstName(session)}.
      </h1>

      <p className={HERO_SUB}>
        Platform administration overview: accounts, companies, jobs and moderation in one
        place.
      </p>

      <div className={HERO_ACTIONS}>
        <Link href="/admin" className={HERO_PRIMARY}>
          Open admin dashboard
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
    </div>
  );
}

/** The hero is the only part of the page that depends on who is signed in. */
async function RoleHero() {
  await connection();
  const session = await getSessionProfile();

  if (!session) return <GuestHero />;
  if (session.role === "candidate") {
    // The same engine the dashboard uses, so the two figures can never disagree.
    const completion = await getCandidateCompletion(session.userId);
    return (
      <CandidateHero
        session={session}
        completion={completion ? completion.score : null}
      />
    );
  }
  if (session.role === "employer") return <EmployerHero session={session} />;
  return <AdminHero session={session} />;
}

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <AosInit />
      <section className="hero-gradient relative overflow-hidden pb-16 sm:pb-20">
        <header className="hero-nav relative z-20 mx-auto mt-4 flex w-[calc(100%-2rem)] max-w-3xl items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 sm:mt-6 sm:rounded-full sm:px-4">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-full px-1 text-sm font-semibold tracking-tight text-hero-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span>TalentOS</span>
          </Link>

          <nav aria-label="Marketing" className="flex items-center gap-1">
            <Link
              href="/jobs"
              className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-medium text-hero-ink transition-colors duration-150 ease-standard hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Jobs
            </Link>
            <div className="hidden items-center gap-1 md:flex">
              {[
                { href: "/", label: "Home" },
                { href: "#candidates", label: "For candidates" },
                { href: "#employers", label: "For employers" },
                { href: "#how-it-works", label: "Features" },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="rounded-full px-3 py-1.5 text-sm text-hero-ink-muted transition-colors duration-150 ease-standard hover:bg-white/10 hover:text-hero-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </nav>

          <Suspense fallback={<GuestControls tone="hero" />}>
            <SessionNavSlot tone="hero" />
          </Suspense>
        </header>

        <Suspense fallback={<GuestHero />}>
          <RoleHero />
        </Suspense>

        <div className="relative z-10">
          <ProductPreview />
        </div>
      </section>

      <main id="main" tabIndex={-1} className="flex flex-1 flex-col">
        <section
          id="how-it-works"
          aria-labelledby="how-it-works-title"
          className="mx-auto w-full max-w-5xl px-6 py-20"
        >
          <div data-aos="rise" className="flex flex-col items-center gap-3 text-center">
            <p className="text-xs font-semibold tracking-wide text-brand">How it works</p>
            <h2
              id="how-it-works-title"
              className="text-3xl font-semibold tracking-tight text-ink text-balance sm:text-4xl"
            >
              Three steps, either side
            </h2>
            <p className="max-w-lg text-sm leading-relaxed text-ink-secondary">
              No hidden scoring, no dead-end forms. The same simple path for the person
              applying and the person hiring.
            </p>
          </div>

          <ol className="mt-12 grid gap-4 sm:grid-cols-3">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                data-aos="rise"
                data-aos-delay={index * 60}
                className="rounded-2xl border border-line bg-surface p-6 shadow-[0_18px_40px_-32px_rgba(80,30,5,0.35)]"
              >
                <span className="grid size-9 place-items-center rounded-full bg-espresso text-sm font-semibold text-white">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  {step.copy}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-label="Who it is for"
          className="mx-auto w-full max-w-5xl px-6 pb-20"
        >
          <div className="grid gap-4 lg:grid-cols-2">
            {AUDIENCES.map((audience, index) => {
              const Icon = audience.icon;
              return (
                <article
                  key={audience.id}
                  id={audience.id}
                  data-aos="rise"
                  data-aos-delay={index * 60}
                  className="flex flex-col rounded-2xl border border-line bg-surface p-8 shadow-[0_18px_40px_-32px_rgba(80,30,5,0.35)]"
                >
                  <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <p className="mt-5 text-xs font-semibold tracking-wide text-brand">
                    {audience.eyebrow}
                  </p>
                  <h2 className="mt-2 text-2xl leading-snug font-semibold tracking-tight text-ink text-balance">
                    {audience.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                    {audience.copy}
                  </p>

                  <ul className="mt-6 flex flex-col gap-2.5">
                    {audience.points.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2 text-sm text-ink-secondary"
                      >
                        <Check
                          aria-hidden
                          className="mt-0.5 size-4 shrink-0 text-brand"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-8">
                    <Link
                      href="/signup"
                      className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      {audience.cta}
                      <ArrowRight aria-hidden className="size-4" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="bg-espresso">
          <div
            data-aos="rise"
            className="mx-auto flex w-full max-w-3xl flex-col items-center px-6 py-20 text-center"
          >
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1 text-xs font-medium text-hero-ink-muted">
              <Sparkles aria-hidden className="size-3.5 text-coral" />
              Start with what you already have
            </p>
            <h2 className="mt-5 text-3xl font-semibold tracking-tight text-hero-ink text-balance sm:text-4xl">
              Ready when you are
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-hero-ink-muted">
              Create an account, choose your side, and start with the CV or the role brief
              you already have.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/signup"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white transition-colors duration-150 ease-standard hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Get started
                <ArrowRight aria-hidden className="size-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-11 items-center justify-center rounded-full border border-white/25 px-6 text-sm font-semibold text-hero-ink transition-colors duration-150 ease-standard hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                I already have an account
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-canvas">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-3 px-6 py-8 text-xs text-ink-muted sm:flex-row">
          <span>TalentOS — recruitment, explained.</span>
          <span>In active development.</span>
        </div>
      </footer>
    </div>
  );
}
