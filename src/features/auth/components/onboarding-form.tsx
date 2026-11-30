"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { UserRole } from "@/types";
import { initialFormState } from "../form-state";
import { completeOnboardingAction } from "../onboarding-actions";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";

export type OnboardingDefaults = {
  fullName: string;
  headline: string;
  location: string;
  discoverable: boolean;
  jobTitle: string;
};

export function OnboardingForm({
  role,
  defaults,
}: {
  role: UserRole;
  defaults: OnboardingDefaults;
}) {
  const [state, formAction] = useActionState(completeOnboardingAction, initialFormState);
  const fieldErrors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {state.status === "error" && state.message ? (
        <FormMessage tone="error">{state.message}</FormMessage>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="full_name">Full name</Label>
        <Input
          id="full_name"
          name="full_name"
          type="text"
          autoComplete="name"
          defaultValue={defaults.fullName}
          required
          aria-invalid={fieldErrors.full_name ? true : undefined}
          aria-describedby={fieldErrors.full_name ? "full_name-error" : undefined}
        />
        {fieldErrors.full_name ? (
          <FieldMessage id="full_name-error">{fieldErrors.full_name}</FieldMessage>
        ) : null}
      </div>

      {role === "candidate" ? (
        <>
          <div className="flex flex-col gap-2">
            <Label htmlFor="headline">Headline</Label>
            <Input
              id="headline"
              name="headline"
              type="text"
              defaultValue={defaults.headline}
              placeholder="Backend engineer, four years in fintech"
              aria-invalid={fieldErrors.headline ? true : undefined}
              aria-describedby={fieldErrors.headline ? "headline-error" : "headline-hint"}
            />
            {fieldErrors.headline ? (
              <FieldMessage id="headline-error">{fieldErrors.headline}</FieldMessage>
            ) : (
              <p id="headline-hint" className="text-sm text-ink-muted">
                One line. It is the first thing an employer reads.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              name="location"
              type="text"
              autoComplete="address-level2"
              defaultValue={defaults.location}
              placeholder="Lahore, Pakistan"
              aria-invalid={fieldErrors.location ? true : undefined}
              aria-describedby={fieldErrors.location ? "location-error" : undefined}
            />
            {fieldErrors.location ? (
              <FieldMessage id="location-error">{fieldErrors.location}</FieldMessage>
            ) : null}
          </div>

          <div className="flex items-start gap-3 rounded-md border border-line-strong bg-surface p-3">
            <input
              id="is_discoverable"
              name="is_discoverable"
              type="checkbox"
              defaultChecked={defaults.discoverable}
              className="mt-1 size-4 accent-[var(--brand)]"
            />
            <div className="flex flex-col gap-1">
              <Label htmlFor="is_discoverable" className="text-ink">
                Let employers find me
              </Label>
              <p className="text-sm text-ink-secondary">
                Your headline and summary appear in employer search. Contact details stay
                private until you apply to one of their jobs.
              </p>
            </div>
          </div>
        </>
      ) : null}

      {role === "employer" ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor="job_title">Your role at the company</Label>
          <Input
            id="job_title"
            name="job_title"
            type="text"
            autoComplete="organization-title"
            defaultValue={defaults.jobTitle}
            placeholder="Hiring manager"
            aria-invalid={fieldErrors.job_title ? true : undefined}
            aria-describedby={
              fieldErrors.job_title ? "job_title-error" : "job_title-hint"
            }
          />
          {fieldErrors.job_title ? (
            <FieldMessage id="job_title-error">{fieldErrors.job_title}</FieldMessage>
          ) : (
            <p id="job_title-hint" className="text-sm text-ink-muted">
              Shown to your team, not to candidates.
            </p>
          )}
        </div>
      ) : null}

      <SubmitButton>Save and continue</SubmitButton>
    </form>
  );
}
