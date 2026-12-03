"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Bookmark } from "lucide-react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { formatDayMonthYear } from "@/lib/dates";
import { initialFormState, type FormState } from "@/lib/forms";
import {
  ARRANGEMENT_LABEL,
  EMPLOYMENT_LABEL,
  formatSalary,
  type EmploymentType,
  type WorkArrangement,
} from "@/lib/jobs/discovery";
import { toggleSavedJobAction } from "../actions";
import type { SavedJobView } from "../rows";

/**
 * One saved job. A closed or moderated job has no public row, so it is kept in
 * the list and labelled honestly instead of disappearing without explanation.
 */
export function SavedJobRow({
  jobId,
  job,
  savedAt,
}: {
  jobId: string;
  job: SavedJobView | null;
  savedAt: string;
}) {
  const [state, formAction] = useActionState(toggleSavedJobAction, initialFormState);

  if (!job) {
    return (
      <article className="rounded-lg border border-line bg-surface p-5 shadow-raised">
        <p className="text-base font-medium text-ink">This job is no longer open.</p>
        <p className="mt-1 text-sm text-ink-secondary">
          It was saved {formatDayMonthYear(savedAt)} and has since been closed or removed.
        </p>
        <div className="mt-4 border-t border-line pt-3">
          <RemoveForm jobId={jobId} formAction={formAction} state={state} />
        </div>
      </article>
    );
  }

  const salary = formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency);
  const arrangement =
    ARRANGEMENT_LABEL[job.workArrangement as WorkArrangement] ?? job.workArrangement;
  const employment =
    EMPLOYMENT_LABEL[job.employmentType as EmploymentType] ?? job.employmentType;

  return (
    <article className="rounded-lg border border-line bg-surface p-5 shadow-raised">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            href={`/jobs/${job.id}`}
            className="text-lg font-semibold text-ink underline-offset-4 hover:underline"
          >
            {job.title}
          </Link>
          {job.companyName ? (
            <p className="mt-0.5 text-sm text-ink-secondary">{job.companyName}</p>
          ) : null}
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
            <span>{job.location ?? "Location not stated"}</span>
            <span aria-hidden>·</span>
            <span>{arrangement}</span>
            <span aria-hidden>·</span>
            <span>{employment}</span>
          </p>
        </div>

        <div className="flex flex-col items-end gap-1">
          {salary ? (
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-ink">
              {salary}
            </span>
          ) : null}
          <p className="text-xs text-ink-muted">Saved {formatDayMonthYear(savedAt)}</p>
        </div>
      </div>

      <div className="mt-4 border-t border-line pt-3">
        <RemoveForm jobId={jobId} formAction={formAction} state={state} />
      </div>
    </article>
  );
}

function RemoveForm({
  jobId,
  formAction,
  state,
}: {
  jobId: string;
  formAction: (formData: FormData) => void;
  state: FormState;
}) {
  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="job_id" value={jobId} />
      <input type="hidden" name="intent" value="remove" />
      {state.status === "error" && state.message ? (
        <FormMessage tone="error">{state.message}</FormMessage>
      ) : null}
      <div>
        <Button type="submit" variant="ghost" size="sm">
          <Bookmark aria-hidden className="size-4" />
          Remove from saved
        </Button>
      </div>
    </form>
  );
}
