"use client";

import { useActionState } from "react";
import { resendVerificationAction } from "../actions";
import { initialFormState } from "../form-state";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";

export function ResendVerificationForm({ email }: { email: string }) {
  const [state, formAction] = useActionState(resendVerificationAction, initialFormState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="email" value={email} />
      {state.message ? (
        <FormMessage tone={state.status === "error" ? "error" : "notice"}>
          {state.message}
        </FormMessage>
      ) : null}
      <SubmitButton>Resend confirmation email</SubmitButton>
    </form>
  );
}
