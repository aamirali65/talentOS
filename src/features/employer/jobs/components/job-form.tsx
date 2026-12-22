"use client";

import { useActionState } from "react";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ARRANGEMENT_LABEL, EMPLOYMENT_LABEL } from "@/lib/jobs/discovery";
import { initialFormState, type FormState } from "@/lib/forms";
import { EMPLOYMENT_TYPES, WORK_ARRANGEMENTS, type JobValues } from "../validation";

type Action = (previous: FormState, formData: FormData) => Promise<FormState>;

export function JobForm({
  action,
  defaults,
  jobId,
  submitLabel,
}: {
  action: Action;
  defaults: JobValues;
  jobId?: string;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="flex flex-col gap-8" noValidate>
      {jobId ? <input type="hidden" name="id" value={jobId} /> : null}
      {state.message ? (
        <FormMessage tone={state.status === "error" ? "error" : "notice"}>
          {state.message}
        </FormMessage>
      ) : null}

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold text-ink">Job details</h2>
          <p className="text-sm text-ink-secondary">
            What a candidate reads before they apply. New jobs start as drafts.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="title">Job title</Label>
          <Input
            id="title"
            name="title"
            type="text"
            defaultValue={defaults.title}
            required
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={errors.title ? "title-error" : undefined}
          />
          {errors.title ? (
            <FieldMessage id="title-error">{errors.title}</FieldMessage>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            name="description"
            rows={6}
            defaultValue={defaults.description}
            placeholder="What the role does and who it is for."
            required
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? "description-error" : undefined}
          />
          {errors.description ? (
            <FieldMessage id="description-error">{errors.description}</FieldMessage>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="work_arrangement">Work arrangement</Label>
            <Select
              id="work_arrangement"
              name="work_arrangement"
              defaultValue={defaults.workArrangement}
              aria-invalid={errors.work_arrangement ? true : undefined}
              aria-describedby={
                errors.work_arrangement ? "work_arrangement-error" : undefined
              }
            >
              {WORK_ARRANGEMENTS.map((value) => (
                <option key={value} value={value}>
                  {ARRANGEMENT_LABEL[value]}
                </option>
              ))}
            </Select>
            {errors.work_arrangement ? (
              <FieldMessage id="work_arrangement-error">
                {errors.work_arrangement}
              </FieldMessage>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="employment_type">Employment type</Label>
            <Select
              id="employment_type"
              name="employment_type"
              defaultValue={defaults.employmentType}
              aria-invalid={errors.employment_type ? true : undefined}
              aria-describedby={
                errors.employment_type ? "employment_type-error" : undefined
              }
            >
              {EMPLOYMENT_TYPES.map((value) => (
                <option key={value} value={value}>
                  {EMPLOYMENT_LABEL[value]}
                </option>
              ))}
            </Select>
            {errors.employment_type ? (
              <FieldMessage id="employment_type-error">
                {errors.employment_type}
              </FieldMessage>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              name="location"
              type="text"
              defaultValue={defaults.location ?? ""}
              aria-invalid={errors.location ? true : undefined}
              aria-describedby={errors.location ? "location-error" : undefined}
            />
            {errors.location ? (
              <FieldMessage id="location-error">{errors.location}</FieldMessage>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="experience_level">Experience level</Label>
            <Input
              id="experience_level"
              name="experience_level"
              type="text"
              defaultValue={defaults.experienceLevel ?? ""}
              placeholder="Mid-level"
              aria-invalid={errors.experience_level ? true : undefined}
              aria-describedby={
                errors.experience_level ? "experience_level-error" : undefined
              }
            />
            {errors.experience_level ? (
              <FieldMessage id="experience_level-error">
                {errors.experience_level}
              </FieldMessage>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="min_experience_years">Minimum years of experience</Label>
          <Input
            id="min_experience_years"
            name="min_experience_years"
            type="number"
            min="0"
            max="70"
            step="0.5"
            inputMode="decimal"
            className="max-w-40"
            defaultValue={defaults.minExperienceYears ?? ""}
            aria-invalid={errors.min_experience_years ? true : undefined}
            aria-describedby={
              errors.min_experience_years ? "min_experience_years-error" : undefined
            }
          />
          {errors.min_experience_years ? (
            <FieldMessage id="min_experience_years-error">
              {errors.min_experience_years}
            </FieldMessage>
          ) : null}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold text-ink">Salary</h2>
          <p className="text-sm text-ink-secondary">
            Optional. A range is more useful to a candidate than a single figure.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="salary_min">From</Label>
            <Input
              id="salary_min"
              name="salary_min"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              defaultValue={defaults.salaryMin ?? ""}
              aria-invalid={errors.salary_min ? true : undefined}
              aria-describedby={errors.salary_min ? "salary_min-error" : undefined}
            />
            {errors.salary_min ? (
              <FieldMessage id="salary_min-error">{errors.salary_min}</FieldMessage>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="salary_max">To</Label>
            <Input
              id="salary_max"
              name="salary_max"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              defaultValue={defaults.salaryMax ?? ""}
              aria-invalid={errors.salary_max ? true : undefined}
              aria-describedby={errors.salary_max ? "salary_max-error" : undefined}
            />
            {errors.salary_max ? (
              <FieldMessage id="salary_max-error">{errors.salary_max}</FieldMessage>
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
              aria-invalid={errors.salary_currency ? true : undefined}
              aria-describedby={
                errors.salary_currency ? "salary_currency-error" : "salary_currency-hint"
              }
            />
            {errors.salary_currency ? (
              <FieldMessage id="salary_currency-error">
                {errors.salary_currency}
              </FieldMessage>
            ) : (
              <p id="salary_currency-hint" className="text-sm text-ink-muted">
                Three-letter code, e.g. USD.
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="flex items-center gap-4 border-t border-line pt-6">
        <SubmitButton className="w-auto">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
