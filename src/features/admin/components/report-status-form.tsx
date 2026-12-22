"use client";

import { useActionState } from "react";
import { initialFormState } from "@/lib/forms";
import { setReportStatusAction } from "../actions";
import type { ReportMove } from "../reports";

const BUTTON =
  "inline-flex h-8 items-center justify-center rounded-md border border-line-strong bg-surface px-2.5 text-sm font-medium whitespace-nowrap text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60";

/**
 * The review control. Only the moves the current status allows are offered, so
 * a closed report shows "Reopen" and nothing else. Each button names what it
 * acts on for a screen reader, where a row of bare "Resolve" buttons would be
 * ambiguous.
 */
export function ReportStatusForm({
  reportId,
  subject,
  moves,
}: {
  reportId: string;
  /** e.g. "Spam on Job: Alpha Published Role", announced after each label. */
  subject: string;
  moves: ReportMove[];
}) {
  const [state, formAction, pending] = useActionState(
    setReportStatusAction,
    initialFormState,
  );

  if (moves.length === 0) return null;

  return (
    <form action={formAction} className="mt-2 flex flex-col gap-1">
      <input type="hidden" name="id" value={reportId} />

      <div className="flex flex-wrap items-center gap-1.5">
        {moves.map((move) => (
          <button
            key={move.status}
            type="submit"
            name="status"
            value={move.status}
            disabled={pending}
            className={BUTTON}
          >
            {move.label}
            <span className="sr-only"> report: {subject}</span>
          </button>
        ))}
      </div>

      {state.message ? (
        state.status === "error" ? (
          <p role="alert" className="max-w-56 text-xs text-negative">
            {state.message}
          </p>
        ) : (
          // The new status is visible in the pill above; the sentence is
          // announced without adding a second line to every row.
          <p role="status" className="sr-only">
            {state.message}
          </p>
        )
      ) : null}
    </form>
  );
}
