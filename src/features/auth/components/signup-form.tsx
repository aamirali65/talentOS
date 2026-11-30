"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signUpAction } from "../actions";
import { initialFormState } from "../form-state";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";

const ROLE_OPTIONS = [
  {
    value: "candidate",
    label: "I am looking for work",
    hint: "Build a profile, upload a CV, apply to jobs.",
  },
  {
    value: "employer",
    label: "I am hiring",
    hint: "Post roles, review applicants, search talent.",
  },
] as const;

export function SignUpForm() {
  const [state, formAction] = useActionState(signUpAction, initialFormState);
  const fieldErrors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {state.status === "error" && state.message ? (
        <FormMessage tone="error">{state.message}</FormMessage>
      ) : null}

      <fieldset className="flex flex-col gap-2">
        <legend className="text-base font-medium text-ink-secondary">I am here to</legend>
        <div className="flex flex-col gap-2">
          {ROLE_OPTIONS.map((option, index) => (
            <label
              key={option.value}
              className="flex cursor-pointer items-start gap-3 rounded-md border border-line-strong bg-surface p-3 transition-colors duration-150 ease-standard hover:bg-sunken has-checked:border-brand has-checked:bg-brand-soft"
            >
              <input
                type="radio"
                name="role"
                value={option.value}
                defaultChecked={index === 0}
                className="mt-1 size-4 accent-[var(--brand)]"
              />
              <span className="flex flex-col gap-1">
                <span className="text-base font-medium text-ink">{option.label}</span>
                <span className="text-sm text-ink-secondary">{option.hint}</span>
              </span>
            </label>
          ))}
        </div>
        {fieldErrors.role ? (
          <FieldMessage id="role-error">{fieldErrors.role}</FieldMessage>
        ) : null}
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="full_name">Full name</Label>
        <Input
          id="full_name"
          name="full_name"
          type="text"
          autoComplete="name"
          required
          aria-invalid={fieldErrors.full_name ? true : undefined}
          aria-describedby={fieldErrors.full_name ? "full_name-error" : undefined}
        />
        {fieldErrors.full_name ? (
          <FieldMessage id="full_name-error">{fieldErrors.full_name}</FieldMessage>
        ) : null}
      </div>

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

      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Password</Label>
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

      <SubmitButton>Create account</SubmitButton>
    </form>
  );
}
