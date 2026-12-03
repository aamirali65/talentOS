"use client";

import { useActionState, useEffect, useRef } from "react";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initialFormState } from "@/lib/forms";
import { changePasswordAction } from "../actions";

/**
 * Change password. The current password is required and verified by the
 * action; the new one meets the shared rule and must be confirmed.
 */
export function PasswordForm() {
  const [state, formAction] = useActionState(changePasswordAction, initialFormState);
  const fieldErrors = state.fieldErrors ?? {};
  const formRef = useRef<HTMLFormElement>(null);

  // Clear the fields after a successful change so a second submit cannot reuse
  // the just-retired password.
  useEffect(() => {
    if (state.status === "notice") formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4" noValidate>
      {state.message ? (
        <FormMessage tone={state.status === "error" ? "error" : "notice"}>
          {state.message}
        </FormMessage>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="password-current">Current password</Label>
        <Input
          id="password-current"
          name="current_password"
          type="password"
          autoComplete="current-password"
          aria-invalid={fieldErrors.current_password ? true : undefined}
          aria-describedby={
            fieldErrors.current_password ? "password-current-error" : undefined
          }
        />
        {fieldErrors.current_password ? (
          <FieldMessage id="password-current-error">
            {fieldErrors.current_password}
          </FieldMessage>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="password-new">New password</Label>
        <Input
          id="password-new"
          name="new_password"
          type="password"
          autoComplete="new-password"
          aria-invalid={fieldErrors.new_password ? true : undefined}
          aria-describedby={
            fieldErrors.new_password
              ? "password-new-hint password-new-error"
              : "password-new-hint"
          }
        />
        <p id="password-new-hint" className="text-sm text-ink-muted">
          At least 8 characters.
        </p>
        {fieldErrors.new_password ? (
          <FieldMessage id="password-new-error">{fieldErrors.new_password}</FieldMessage>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="password-confirm">Confirm new password</Label>
        <Input
          id="password-confirm"
          name="confirm_password"
          type="password"
          autoComplete="new-password"
          aria-invalid={fieldErrors.confirm_password ? true : undefined}
          aria-describedby={
            fieldErrors.confirm_password ? "password-confirm-error" : undefined
          }
        />
        {fieldErrors.confirm_password ? (
          <FieldMessage id="password-confirm-error">
            {fieldErrors.confirm_password}
          </FieldMessage>
        ) : null}
      </div>

      <div className="flex items-center gap-3">
        <SubmitButton className="w-auto">Change password</SubmitButton>
      </div>
    </form>
  );
}
