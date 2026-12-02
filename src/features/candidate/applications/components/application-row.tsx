"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { formatDayMonthYear } from "@/lib/dates";
import { initialFormState } from "@/lib/forms";
import { withdrawApplicationAction } from "../actions";
import { APPLICATION_STATUS_LABELS } from "../stats";
import { canWithdraw, statusTone } from "../tracking";

const TONE_CLASS = {
  brand: "bg-brand",
  positive: "bg-positive",
  negative: "bg-negative",
  neutral: "bg-line-strong",
} as const;

export type ApplicationRowView = {
  id: string;
  jobId: string;
  jobTitle: string;
  companyName: string | null;
  status: string;
  submittedAt: string;
};

/** One application in the tracking list, with a confirm-then-withdraw step. */
export function ApplicationRow({ application }: { application: ApplicationRowView }) {
  const [state, formAction] = useActionState(withdrawApplicationAction, initialFormState);
  const label =
    APPLICATION_STATUS_LABELS[
      application.status as keyof typeof APPLICATION_STATUS_LABELS
    ];

  return (
    <article className="rounded-lg border border-line bg-surface p-5 shadow-raised">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            href={`/jobs/${application.jobId}`}
            className="text-lg font-semibold text-ink underline-offset-4 hover:underline"
          >
            {application.jobTitle}
          </Link>
          {application.companyName ? (
            <p className="mt-0.5 text-sm text-ink-secondary">{application.companyName}</p>
          ) : null}
          <p className="mt-1 text-xs text-ink-muted">
            Applied {formatDayMonthYear(application.submittedAt)}
          </p>
        </div>

        <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
          <span
            aria-hidden
            className={`size-2 rounded-full ${TONE_CLASS[statusTone(application.status)]}`}
          />
          {label ?? application.status}
        </p>
      </div>

      {canWithdraw(application.status) ? (
        <div className="mt-4 border-t border-line pt-3">
          <details>
            <summary className="w-fit cursor-pointer text-sm text-negative hover:underline">
              Withdraw application
            </summary>
            <form action={formAction} className="flex flex-col gap-3 pt-3">
              <input type="hidden" name="id" value={application.id} />
              {state.message ? (
                <FormMessage tone={state.status === "error" ? "error" : "notice"}>
                  {state.message}
                </FormMessage>
              ) : null}
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" variant="destructive" size="sm">
                  Yes, withdraw this application
                </Button>
                <span className="text-sm text-ink-muted">
                  The employer can see that it was withdrawn.
                </span>
              </div>
            </form>
          </details>
        </div>
      ) : null}
    </article>
  );
}

/** The empty state and the open-jobs path for a candidate with no applications. */
export function NoApplications() {
  return (
    <div className="rounded-lg border border-line bg-surface p-6 text-center shadow-raised">
      <p className="text-base text-ink-secondary">
        You have not applied to any jobs yet.
      </p>
      <Link
        href="/jobs"
        className="mt-4 inline-flex h-10 items-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white transition-colors duration-150 ease-standard hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Browse open jobs
        <ArrowRight aria-hidden className="size-4" />
      </Link>
    </div>
  );
}
