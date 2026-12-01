"use client";

import { useActionState } from "react";
import type { ModerationStatus } from "@/lib/admin/jobs-list";
import { initialFormState } from "@/lib/forms";
import { setJobModerationAction } from "../actions";

const BUTTON =
  "inline-flex h-8 items-center justify-center rounded-md border border-line-strong bg-surface px-2.5 text-xs font-medium whitespace-nowrap text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60";

/**
 * The moderation control. Only the decisions that would change something are
 * offered, so the panel never shows a button that could only answer "already
 * the case". The buttons are small and wrap, because three of them sit in one
 * cell on a phone.
 */
export function ModerationForm({
  jobId,
  title,
  moderation,
}: {
  jobId: string;
  title: string;
  moderation: ModerationStatus;
}) {
  const [state, formAction, pending] = useActionState(
    setJobModerationAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={jobId} />

      <div className="flex flex-wrap justify-end gap-1.5 sm:flex-nowrap">
        {moderation !== "approved" ? (
          <button
            type="submit"
            name="decision"
            value="approve"
            disabled={pending}
            className={BUTTON}
          >
            Approve
            <span className="sr-only"> {title}</span>
          </button>
        ) : null}

        {moderation !== "flagged" ? (
          <button
            type="submit"
            name="decision"
            value="flag"
            disabled={pending}
            className={BUTTON}
          >
            Flag
            <span className="sr-only"> {title}</span>
          </button>
        ) : null}

        {moderation !== "removed" ? (
          <button
            type="submit"
            name="decision"
            value="remove"
            disabled={pending}
            className={BUTTON}
          >
            Remove
            <span className="sr-only"> {title}</span>
          </button>
        ) : null}
      </div>

      {state.message ? (
        state.status === "error" ? (
          <p role="alert" className="max-w-48 text-right text-xs text-negative">
            {state.message}
          </p>
        ) : (
          <p role="status" className="sr-only">
            {state.message}
          </p>
        )
      ) : null}
    </form>
  );
}
