"use client";

import { useActionState } from "react";
import type { VerificationStatus } from "@/lib/admin/companies-list";
import { initialFormState } from "@/lib/forms";
import { setCompanyVerificationAction } from "../actions";

const BUTTON =
  "inline-flex h-8 items-center justify-center rounded-md border border-line-strong bg-surface px-2.5 text-sm font-medium whitespace-nowrap text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60";

/**
 * The verify/reject control. The button for the status the company is already
 * in is not offered, so the panel never shows a control that could only answer
 * "that is already the case". The company name is announced on each button for
 * a screen reader, where a row of bare "Verify" buttons would be ambiguous.
 */
export function VerificationForm({
  companyId,
  name,
  status,
}: {
  companyId: string;
  name: string;
  status: VerificationStatus;
}) {
  const [state, formAction, pending] = useActionState(
    setCompanyVerificationAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={companyId} />

      <div className="flex items-center gap-1.5">
        {status !== "verified" ? (
          <button
            type="submit"
            name="decision"
            value="verify"
            disabled={pending}
            className={BUTTON}
          >
            Verify
            <span className="sr-only"> {name}</span>
          </button>
        ) : null}

        {status !== "rejected" ? (
          <button
            type="submit"
            name="decision"
            value="reject"
            disabled={pending}
            className={BUTTON}
          >
            Reject
            <span className="sr-only"> {name}</span>
          </button>
        ) : null}
      </div>

      {state.message ? (
        state.status === "error" ? (
          <p role="alert" className="max-w-48 text-right text-xs text-negative">
            {state.message}
          </p>
        ) : (
          // The new status is visible in the row; the sentence is announced
          // without taking width that would squeeze the company column.
          <p role="status" className="sr-only">
            {state.message}
          </p>
        )
      ) : null}
    </form>
  );
}
