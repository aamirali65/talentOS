import { SessionNav } from "@/components/shared/session-nav";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-8">
      <header className="flex items-center justify-between gap-6">
        <span className="text-sm font-semibold tracking-tight text-ink">TalentOS</span>
        <SessionNav />
      </header>

      <div className="flex flex-1 flex-col justify-center py-16">
        <p className="font-mono text-xs text-ink-muted">Recruitment platform</p>

        <h1 className="mt-6 text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          TalentOS
        </h1>

        <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-secondary">
          Find the right opportunity. Discover the right talent.
        </p>

        <div className="mt-12 grid gap-8 border-t border-line pt-8 sm:grid-cols-2">
          <section>
            <h2 className="text-sm font-medium text-ink">For candidates</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Build a professional profile, have your CV analysed, find roles that fit
              your skills, and track every application in one place.
            </p>
          </section>

          <section>
            <h2 className="text-sm font-medium text-ink">For employers</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Publish roles, review matched talent with an explanation of every score, and
              manage a hiring pipeline from application to offer.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
