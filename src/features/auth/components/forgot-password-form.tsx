"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordResetAction } from "../actions";
import { initialFormState } from "../form-state";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(
    requestPasswordResetAction,
    initialFormState,
  );
  const fieldErrors = state.fieldErrors ?? {};

  if (state.status === "notice" && state.message) {
    return <FormMessage tone="notice">{state.message}</FormMessage>;
  }

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {state.status === "error" && state.message ? (
        <FormMessage tone="error">{state.message}</FormMessage>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={fieldErrors.email ? true : undefined}
          aria-describedby={fieldErrors.email ? "email-error" : undefined}
        />
        {fieldErrors.email ? (
          <FieldMessage id="email-error">{fieldErrors.email}</FieldMessage>
        ) : null}
      </div>

      <SubmitButton>Send reset link</SubmitButton>
    </form>
  );
}
