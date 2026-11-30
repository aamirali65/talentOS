"use client";

import { useActionState } from "react";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { initialFormState } from "@/lib/forms";
import { saveProfileAction } from "../actions";
import { WORK_ARRANGEMENTS, type ProfileValues } from "../validation";

const ARRANGEMENT_LABELS: Record<(typeof WORK_ARRANGEMENTS)[number], string> = {
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "On site",
};

export function ProfileForm({
  defaults,
  email,
}: {
  defaults: ProfileValues;
  email: string;
}) {
  const [state, formAction] = useActionState(saveProfileAction, initialFormState);
  const fieldErrors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="flex flex-col gap-8" noValidate>
      {state.message ? (
        <FormMessage tone={state.status === "error" ? "error" : "notice"}>
          {state.message}
        </FormMessage>
      ) : null}

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold text-ink">Personal details</h2>
          <p className="text-sm text-ink-secondary">Your name and how we reach you.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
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

          <div className="flex flex-col gap-2">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              defaultValue={defaults.phone ?? ""}
              aria-invalid={fieldErrors.phone ? true : undefined}
              aria-describedby={fieldErrors.phone ? "phone-error" : "phone-hint"}
            />
            {fieldErrors.phone ? (
              <FieldMessage id="phone-error">{fieldErrors.phone}</FieldMessage>
            ) : (
              <p id="phone-hint" className="text-sm text-ink-muted">
                Only visible to an employer you applied to.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="email-readonly">Email</Label>
          <Input id="email-readonly" type="email" value={email} readOnly disabled />
          <p className="text-sm text-ink-muted">
            Changing your email needs a confirmation link, so it is not part of this form.
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold text-ink">How you present yourself</h2>
          <p className="text-sm text-ink-secondary">
            This is what an employer reads first in the candidate directory.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="headline">Headline</Label>
          <Input
            id="headline"
            name="headline"
            type="text"
            defaultValue={defaults.headline ?? ""}
            placeholder="Backend engineer, four years in fintech"
            aria-invalid={fieldErrors.headline ? true : undefined}
            aria-describedby={fieldErrors.headline ? "headline-error" : "headline-hint"}
          />
          {fieldErrors.headline ? (
            <FieldMessage id="headline-error">{fieldErrors.headline}</FieldMessage>
          ) : (
            <p id="headline-hint" className="text-sm text-ink-muted">
              One line, up to 160 characters.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="summary">Summary</Label>
          <Textarea
            id="summary"
            name="summary"
            rows={5}
            defaultValue={defaults.summary ?? ""}
            placeholder="What you work on, what you are good at, what you want next."
            aria-invalid={fieldErrors.summary ? true : undefined}
            aria-describedby={fieldErrors.summary ? "summary-error" : "summary-hint"}
          />
          {fieldErrors.summary ? (
            <FieldMessage id="summary-error">{fieldErrors.summary}</FieldMessage>
          ) : (
            <p id="summary-hint" className="text-sm text-ink-muted">
              Up to 2000 characters. Plain text.
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              name="location"
              type="text"
              defaultValue={defaults.location ?? ""}
              placeholder="Lahore"
              aria-invalid={fieldErrors.location ? true : undefined}
              aria-describedby={fieldErrors.location ? "location-error" : undefined}
            />
            {fieldErrors.location ? (
              <FieldMessage id="location-error">{fieldErrors.location}</FieldMessage>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="country">Country</Label>
            <Input
              id="country"
              name="country"
              type="text"
              autoComplete="country-name"
              defaultValue={defaults.country ?? ""}
              placeholder="Pakistan"
              aria-invalid={fieldErrors.country ? true : undefined}
              aria-describedby={fieldErrors.country ? "country-error" : undefined}
            />
            {fieldErrors.country ? (
              <FieldMessage id="country-error">{fieldErrors.country}</FieldMessage>
            ) : null}
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold text-ink">Preferences</h2>
          <p className="text-sm text-ink-secondary">
            Used to rank matches. Nothing here is visible on your public profile.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="years_experience">Years of experience</Label>
            <Input
              id="years_experience"
              name="years_experience"
              type="number"
              min="0"
              max="70"
              step="0.5"
              inputMode="decimal"
              defaultValue={defaults.yearsExperience ?? ""}
              aria-invalid={fieldErrors.years_experience ? true : undefined}
              aria-describedby={
                fieldErrors.years_experience ? "years_experience-error" : undefined
              }
            />
            {fieldErrors.years_experience ? (
              <FieldMessage id="years_experience-error">
                {fieldErrors.years_experience}
              </FieldMessage>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="preferred_work_arrangement">Work arrangement</Label>
            <Select
              id="preferred_work_arrangement"
              name="preferred_work_arrangement"
              defaultValue={defaults.workArrangement ?? ""}
              aria-invalid={fieldErrors.preferred_work_arrangement ? true : undefined}
              aria-describedby={
                fieldErrors.preferred_work_arrangement
                  ? "preferred_work_arrangement-error"
                  : undefined
              }
            >
              <option value="">No preference</option>
              {WORK_ARRANGEMENTS.map((value) => (
                <option key={value} value={value}>
                  {ARRANGEMENT_LABELS[value]}
                </option>
              ))}
            </Select>
            {fieldErrors.preferred_work_arrangement ? (
              <FieldMessage id="preferred_work_arrangement-error">
                {fieldErrors.preferred_work_arrangement}
              </FieldMessage>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="expected_salary_min">Salary from</Label>
            <Input
              id="expected_salary_min"
              name="expected_salary_min"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              defaultValue={defaults.salaryMin ?? ""}
              aria-invalid={fieldErrors.expected_salary_min ? true : undefined}
              aria-describedby={
                fieldErrors.expected_salary_min ? "expected_salary_min-error" : undefined
              }
            />
            {fieldErrors.expected_salary_min ? (
              <FieldMessage id="expected_salary_min-error">
                {fieldErrors.expected_salary_min}
              </FieldMessage>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="expected_salary_max">Salary to</Label>
            <Input
              id="expected_salary_max"
              name="expected_salary_max"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              defaultValue={defaults.salaryMax ?? ""}
              aria-invalid={fieldErrors.expected_salary_max ? true : undefined}
              aria-describedby={
                fieldErrors.expected_salary_max ? "expected_salary_max-error" : undefined
              }
            />
            {fieldErrors.expected_salary_max ? (
              <FieldMessage id="expected_salary_max-error">
                {fieldErrors.expected_salary_max}
              </FieldMessage>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="salary_currency">Currency</Label>
            <Input
              id="salary_currency"
              name="salary_currency"
              type="text"
              maxLength={3}
              defaultValue={defaults.currency}
              aria-invalid={fieldErrors.salary_currency ? true : undefined}
              aria-describedby={
                fieldErrors.salary_currency ? "salary_currency-error" : undefined
              }
            />
            {fieldErrors.salary_currency ? (
              <FieldMessage id="salary_currency-error">
                {fieldErrors.salary_currency}
              </FieldMessage>
            ) : null}
          </div>
        </div>
      </section>

      <div className="flex items-center gap-4 border-t border-line pt-6">
        <SubmitButton className="w-auto">Save profile</SubmitButton>
      </div>
    </form>
  );
}
