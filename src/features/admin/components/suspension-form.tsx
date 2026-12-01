"use client";

import { useActionState } from "react";
import { initialFormState } from "@/lib/forms";
import { setSuspensionAction } from "../actions";

/**
 * The one action on the Users table. It is a form, so it works from the keyboard
 * and from a screen reader without a custom menu, and the pending and refused
 * states are spoken rather than only coloured.
 */
export function SuspensionForm({
  userId,
  name,
  suspended,
}: {
  userId: string;
  name: string;
  suspended: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    setSuspensionAction,
    initialFormState,
  );

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={userId} />
      <input type="hidden" name="action" value={suspended ? "restore" : "suspend"} />

      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-8 items-center justify-center rounded-md border border-line-strong bg-surface px-2.5 text-sm font-medium whitespace-nowrap text-ink transition-colors duration-150 ease-standard hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
      >
        {pending ? "Saving" : suspended ? "Restore" : "Suspend"}
        <span className="sr-only"> {name}</span>
      </button>

      {state.message ? (
        state.status === "error" ? (
          <p role="alert" className="max-w-40 text-right text-xs text-negative">
            {state.message}
          </p>
        ) : (
          // A success is visible in the row itself; it is announced without
          // taking space that squeezes the account column on a phone.
          <p role="status" className="sr-only">
            {state.message}
          </p>
        )
      ) : null}
    </form>
  );
}
