"use client";

import { useActionState, useState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Label } from "@/components/ui/label";
import { initialFormState } from "@/lib/forms";
import { saveVisibilityAction } from "../actions";

/**
 * The candidate's own switch for the employer directory (task 3.3.3).
 *
 * The checkbox is controlled so the box keeps the user's choice while the
 * action runs; the database is still the authority, and the copy describes
 * exactly what the directory view exposes.
 */
export function VisibilityCard({ discoverable }: { discoverable: boolean }) {
  const [state, formAction] = useActionState(saveVisibilityAction, initialFormState);
  const [visible, setVisible] = useState(discoverable);

  return (
    <section
      aria-labelledby="visibility-heading"
      className="mb-6 rounded-lg border border-line bg-surface p-5 shadow-raised"
    >
      <form action={formAction} className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <input
            id="is_discoverable"
            name="is_discoverable"
            type="checkbox"
            checked={visible}
            onChange={(event) => setVisible(event.target.checked)}
            className="mt-1 size-4 accent-[var(--brand)]"
          />
          <div className="flex flex-col gap-1">
            <Label htmlFor="is_discoverable" className="text-ink">
              Visible to employers
            </Label>
            <p className="text-sm text-ink-secondary">
              Your headline, summary, location and work preferences appear in employer
              search. Your name, email and phone stay private until you apply to one of
              their jobs.
            </p>
          </div>
        </div>

        {state.message ? (
          <FormMessage tone={state.status === "error" ? "error" : "notice"}>
            {state.message}
          </FormMessage>
        ) : null}

        <div>
          <SubmitButton className="w-auto">Save visibility</SubmitButton>
        </div>
      </form>
    </section>
  );
}
