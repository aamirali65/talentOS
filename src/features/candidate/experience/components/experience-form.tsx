"use client";

import { useActionState, useEffect, useRef } from "react";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { initialFormState } from "@/lib/forms";
import { saveExperienceAction } from "../actions";
import type { ExperienceEntry } from "../types";
import { EMPLOYMENT_TYPES, type EmploymentType } from "../validation";

const TYPE_LABELS: Record<EmploymentType, string> = {
  full_time: "Full time",
  part_time: "Part time",
  contract: "Contract",
  internship: "Internship",
  temporary: "Temporary",
};

/**
 * One form used for both adding and editing: a saved entry arrives as
 * `defaults` and carries its id in a hidden field, which is what turns the
 * Server Action's insert into an update.
 */
export function ExperienceForm({
  instance,
  defaults,
  onSaved,
}: {
  /** Prefix for element ids, because several forms share a page. */
  instance: string;
  defaults?: ExperienceEntry;
  onSaved?: () => void;
}) {
  const [state, formAction] = useActionState(saveExperienceAction, initialFormState);
  const fieldErrors = state.fieldErrors ?? {};
  const formRef = useRef<HTMLFormElement>(null);
  const endDateRef = useRef<HTMLInputElement>(null);
  const isEdit = Boolean(defaults);

  // A new entry clears itself after a successful save, so pressing save twice
  // does not create the same role twice.
  useEffect(() => {
    if (isEdit || state.status !== "notice") return;
    formRef.current?.reset();
    if (endDateRef.current) endDateRef.current.disabled = false;
    onSaved?.();
  }, [isEdit, state, onSaved]);

  const id = (name: string) => `${instance}-${name}`;

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4" noValidate>
      {defaults ? <input type="hidden" name="id" value={defaults.id} /> : null}

      {state.message ? (
        <FormMessage tone={state.status === "error" ? "error" : "notice"}>
          {state.message}
        </FormMessage>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={id("company_name")}>Company</Label>
          <Input
            id={id("company_name")}
            name="company_name"
            type="text"
            autoComplete="organization"
            defaultValue={defaults?.companyName ?? ""}
            aria-invalid={fieldErrors.company_name ? true : undefined}
            aria-describedby={
              fieldErrors.company_name ? id("company_name-error") : undefined
            }
          />
          {fieldErrors.company_name ? (
            <FieldMessage id={id("company_name-error")}>
              {fieldErrors.company_name}
            </FieldMessage>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={id("job_title")}>Job title</Label>
          <Input
            id={id("job_title")}
            name="job_title"
            type="text"
            autoComplete="organization-title"
            defaultValue={defaults?.jobTitle ?? ""}
            aria-invalid={fieldErrors.job_title ? true : undefined}
            aria-describedby={fieldErrors.job_title ? id("job_title-error") : undefined}
          />
          {fieldErrors.job_title ? (
            <FieldMessage id={id("job_title-error")}>
              {fieldErrors.job_title}
            </FieldMessage>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={id("employment_type")}>Type</Label>
          <Select
            id={id("employment_type")}
            name="employment_type"
            defaultValue={defaults?.employmentType ?? ""}
            aria-invalid={fieldErrors.employment_type ? true : undefined}
            aria-describedby={
              fieldErrors.employment_type ? id("employment_type-error") : undefined
            }
          >
            <option value="">Not specified</option>
            {EMPLOYMENT_TYPES.map((value) => (
              <option key={value} value={value}>
                {TYPE_LABELS[value]}
              </option>
            ))}
          </Select>
          {fieldErrors.employment_type ? (
            <FieldMessage id={id("employment_type-error")}>
              {fieldErrors.employment_type}
            </FieldMessage>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={id("location")}>Location</Label>
          <Input
            id={id("location")}
            name="location"
            type="text"
            defaultValue={defaults?.location ?? ""}
            placeholder="Lahore, or Remote"
            aria-invalid={fieldErrors.location ? true : undefined}
            aria-describedby={fieldErrors.location ? id("location-error") : undefined}
          />
          {fieldErrors.location ? (
            <FieldMessage id={id("location-error")}>{fieldErrors.location}</FieldMessage>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={id("start_date")}>Start date</Label>
          <Input
            id={id("start_date")}
            name="start_date"
            type="date"
            defaultValue={defaults?.startDate ?? ""}
            aria-invalid={fieldErrors.start_date ? true : undefined}
            aria-describedby={fieldErrors.start_date ? id("start_date-error") : undefined}
          />
          {fieldErrors.start_date ? (
            <FieldMessage id={id("start_date-error")}>
              {fieldErrors.start_date}
            </FieldMessage>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={id("end_date")}>End date</Label>
          <Input
            id={id("end_date")}
            name="end_date"
            type="date"
            ref={endDateRef}
            defaultValue={defaults?.endDate ?? ""}
            disabled={defaults?.isCurrent ?? false}
            aria-invalid={fieldErrors.end_date ? true : undefined}
            aria-describedby={fieldErrors.end_date ? id("end_date-error") : undefined}
          />
          {fieldErrors.end_date ? (
            <FieldMessage id={id("end_date-error")}>{fieldErrors.end_date}</FieldMessage>
          ) : null}
        </div>
      </div>

      <label
        htmlFor={id("is_current")}
        className="flex w-fit items-center gap-2 text-sm text-ink-secondary"
      >
        <input
          id={id("is_current")}
          type="checkbox"
          name="is_current"
          defaultChecked={defaults?.isCurrent ?? false}
          onChange={(event) => {
            // The end date is meaningless for a current role. Toggling the DOM
            // is enough: the Server Action also clears it, so a browser with
            // script disabled cannot save an end date alongside "current".
            if (endDateRef.current) endDateRef.current.disabled = event.target.checked;
          }}
          className="size-4 rounded-sm border-line-strong accent-brand"
        />
        This is my current role
      </label>

      <div className="flex flex-col gap-2">
        <Label htmlFor={id("description")}>What you did</Label>
        <Textarea
          id={id("description")}
          name="description"
          rows={4}
          defaultValue={defaults?.description ?? ""}
          placeholder="One or two sentences on the work and the result."
          aria-invalid={fieldErrors.description ? true : undefined}
          aria-describedby={fieldErrors.description ? id("description-error") : undefined}
        />
        {fieldErrors.description ? (
          <FieldMessage id={id("description-error")}>
            {fieldErrors.description}
          </FieldMessage>
        ) : null}
      </div>

      <div className="flex items-center gap-3">
        <SubmitButton className="w-auto">
          {isEdit ? "Save changes" : "Add role"}
        </SubmitButton>
      </div>
    </form>
  );
}
