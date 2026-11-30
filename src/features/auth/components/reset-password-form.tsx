"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updatePasswordAction } from "../actions";
import { initialFormState } from "../form-state";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";

export function ResetPasswordForm() {
  const [state, formAction] = useActionState(updatePasswordAction, initialFormState);
  const fieldErrors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {state.status === "error" && state.message ? (
        <FormMessage tone="error">{state.message}</FormMessage>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="password">New password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={fieldErrors.password ? true : undefined}
          aria-describedby={fieldErrors.password ? "password-error" : "password-hint"}
        />
        {fieldErrors.password ? (
          <FieldMessage id="password-error">{fieldErrors.password}</FieldMessage>
        ) : (
          <p id="password-hint" className="text-sm text-ink-muted">
            At least 8 characters.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="confirm_password">Confirm new password</Label>
        <Input
          id="confirm_password"
          name="confirm_password"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={fieldErrors.confirm_password ? true : undefined}
          aria-describedby={
            fieldErrors.confirm_password ? "confirm-password-error" : undefined
          }
        />
        {fieldErrors.confirm_password ? (
          <FieldMessage id="confirm-password-error">
            {fieldErrors.confirm_password}
          </FieldMessage>
        ) : null}
      </div>

      <SubmitButton>Set new password</SubmitButton>
    </form>
  );
}
