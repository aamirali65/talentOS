"use client";

import { useActionState } from "react";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initialFormState } from "@/lib/forms";
import { saveAccountAction } from "../actions";

/** The editable part of the account: the name an employer sees. */
export function AccountForm({ fullName, email }: { fullName: string; email: string }) {
  const [state, formAction] = useActionState(saveAccountAction, initialFormState);
  const fieldErrors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {state.message ? (
        <FormMessage tone={state.status === "error" ? "error" : "notice"}>
          {state.message}
        </FormMessage>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="account-full_name">Full name</Label>
        <Input
          id="account-full_name"
          name="full_name"
          type="text"
          autoComplete="name"
          defaultValue={fullName}
          aria-invalid={fieldErrors.full_name ? true : undefined}
          aria-describedby={fieldErrors.full_name ? "account-full_name-error" : undefined}
        />
        {fieldErrors.full_name ? (
          <FieldMessage id="account-full_name-error">
            {fieldErrors.full_name}
          </FieldMessage>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="account-email">Email</Label>
        <Input
          id="account-email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          readOnly
          className="bg-sunken text-ink-secondary"
          aria-describedby="account-email-hint"
        />
        <p id="account-email-hint" className="text-sm text-ink-muted">
          This is your sign-in address. Changing it is not available yet.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <SubmitButton className="w-auto">Save details</SubmitButton>
      </div>
    </form>
  );
}
