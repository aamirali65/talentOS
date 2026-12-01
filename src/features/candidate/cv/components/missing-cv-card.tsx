"use client";

import Link from "next/link";
import { useCallback, useSyncExternalStore } from "react";
import { ArrowRight, FileText, Upload, X } from "lucide-react";

const CHANGE_EVENT = "talentos:cv-reminder";

function storageKey(userId: string): string {
  return `talentos.cv-reminder-dismissed:${userId}`;
}

function readDismissed(userId: string): boolean {
  try {
    return window.localStorage.getItem(storageKey(userId)) === "1";
  } catch {
    // Storage can be blocked; showing the prompt is the safe fallback.
    return false;
  }
}

function subscribe(callback: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/**
 * The missing-CV prompt on the dashboard.
 *
 * Prominent until the candidate dismisses it, then a single quiet row. The
 * choice lives in `localStorage` for this browser, because there is no
 * per-candidate dismissal column and inventing one would need a migration.
 *
 * `useSyncExternalStore` keeps the server render (the quiet row) and the client
 * in agreement: a dismissed prompt never flashes back at the candidate.
 */
export function MissingCvCard({ userId }: { userId: string }) {
  const getSnapshot = useCallback(() => readDismissed(userId), [userId]);
  const dismissed = useSyncExternalStore(subscribe, getSnapshot, () => true);

  const dismiss = (): void => {
    try {
      window.localStorage.setItem(storageKey(userId), "1");
      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch {
      // Nothing persisted; the prompt stays, which is honest rather than lost.
    }
  };

  if (dismissed) {
    return (
      <section
        aria-labelledby="cv-title"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <FileText aria-hidden className="size-4 shrink-0 text-ink-muted" />
          <p id="cv-title" className="text-sm text-ink-secondary">
            No CV yet. You can add one whenever you like.
          </p>
        </div>
        <Link
          href="/profile/cv"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Upload CV
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="cv-title"
      className="rounded-lg border border-line bg-surface p-5 shadow-raised"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id="cv-title" className="text-lg font-semibold text-ink">
          Your CV is missing
        </h2>
        <button
          type="button"
          onClick={dismiss}
          className="-mt-1 -mr-1 flex size-8 items-center justify-center rounded-md text-ink-muted transition-colors duration-150 ease-standard hover:bg-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <X aria-hidden className="size-4" />
          <span className="sr-only">Dismiss the CV reminder</span>
        </button>
      </div>

      <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl text-sm text-ink-secondary">
          Upload your resume and TalentOS reads your roles, education and skills into a
          draft you review before anything is saved.
        </p>

        <div className="flex shrink-0 flex-col gap-2 sm:w-52">
          <Link
            href="/profile/cv"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-brand px-3 text-sm font-semibold text-white transition-colors duration-150 ease-standard hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <Upload aria-hidden className="size-4" />
            Upload CV
          </Link>
          <Link
            href="/profile"
            className="inline-flex h-9 items-center justify-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Complete profile manually
          </Link>
        </div>
      </div>
    </section>
  );
}
