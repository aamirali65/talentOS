"use client";

import { useActionState } from "react";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { initialFormState } from "@/lib/forms";
import { submitVerificationAction } from "../actions";
import {
  canRequestVerification,
  VERIFICATION_LABEL,
  VERIFICATION_TONE,
  type EmployerVerificationStatus,
} from "../verification";

/**
 * Submission state only. The button exists where a request is possible and is
 * absent where it is not — a pending or verified company gets a sentence, not a
 * control that could only answer "that is already the case".
 */
export function VerificationCard({ status }: { status: EmployerVerificationStatus }) {
  const [state, formAction] = useActionState(submitVerificationAction, initialFormState);
  const fieldErrors = state.fieldErrors ?? {};

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-ink-secondary">Status</span>
        <span
          className={`inline-flex h-5 items-center rounded-full bg-sunken px-2 text-xs font-medium ${VERIFICATION_TONE[status]}`}
        >
          {VERIFICATION_LABEL[status]}
        </span>
      </div>

      {canRequestVerification(status) ? (
        <form action={formAction} className="flex flex-col gap-4" noValidate>
          {state.message ? (
            <FormMessage tone={state.status === "error" ? "error" : "notice"}>
              {state.message}
            </FormMessage>
          ) : null}

          <div className="flex flex-col gap-2">
            <Label htmlFor="verification-notes">Note for the reviewer</Label>
            <Textarea
              id="verification-notes"
              name="notes"
              rows={3}
              placeholder="Anything that helps us check your company."
              aria-invalid={fieldErrors.notes ? true : undefined}
              aria-describedby={
                fieldErrors.notes ? "verification-notes-error" : "verification-notes-hint"
              }
            />
            {fieldErrors.notes ? (
              <FieldMessage id="verification-notes-error">
                {fieldErrors.notes}
              </FieldMessage>
            ) : (
              <p id="verification-notes-hint" className="text-sm text-ink-muted">
                Optional. Up to 1000 characters.
              </p>
            )}
          </div>

          <div className="border-t border-line pt-6">
            <SubmitButton className="w-auto">Request verification</SubmitButton>
          </div>
        </form>
      ) : (
        <p className="text-sm text-ink-secondary">
          {status === "pending"
            ? "Your request is with the review team. The badge changes when they decide."
            : "Your company is verified."}
        </p>
      )}
    </div>
  );
}
