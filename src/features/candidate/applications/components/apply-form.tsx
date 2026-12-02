"use client";

import { useActionState } from "react";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { initialFormState } from "@/lib/forms";
import { applyToJobAction } from "../actions";
import type { MyResume } from "../queries";
import { MAX_COVER_LETTER } from "../validation";

/**
 * The apply panel. The consent box is a real field, not decoration: the server
 * action and the database both refuse an application without it, so the label
 * says exactly what is being shared and with whom.
 */
export function ApplyForm({
  jobId,
  companyName,
  resumes,
}: {
  jobId: string;
  companyName: string;
  resumes: MyResume[];
}) {
  const [state, formAction] = useActionState(applyToJobAction, initialFormState);
  const errors = state.fieldErrors ?? {};
  const primary = resumes.find((resume) => resume.is_primary) ?? resumes[0];

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="jobId" value={jobId} />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="resumeId">CV</Label>
        <Select
          id="resumeId"
          name="resumeId"
          defaultValue={primary?.id ?? ""}
          aria-invalid={errors.resumeId ? true : undefined}
          aria-describedby={errors.resumeId ? "resume-error" : undefined}
        >
          <option value="">No CV: apply with my profile</option>
          {resumes.map((resume) => (
            <option key={resume.id} value={resume.id}>
              {resume.file_name}
              {resume.is_primary ? " (primary)" : ""}
            </option>
          ))}
        </Select>
        {errors.resumeId ? (
          <FieldMessage id="resume-error">{errors.resumeId}</FieldMessage>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="coverLetter">
          Cover note <span className="font-normal text-ink-muted">(optional)</span>
        </Label>
        <Textarea
          id="coverLetter"
          name="coverLetter"
          rows={4}
          maxLength={MAX_COVER_LETTER}
          placeholder="What makes you a good fit for this role?"
          aria-invalid={errors.coverLetter ? true : undefined}
          aria-describedby={errors.coverLetter ? "cover-error" : "cover-hint"}
        />
        {errors.coverLetter ? (
          <FieldMessage id="cover-error">{errors.coverLetter}</FieldMessage>
        ) : (
          <p id="cover-hint" className="text-xs text-ink-muted">
            Up to {MAX_COVER_LETTER.toLocaleString("en-US")} characters.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-start gap-2.5">
          <input
            id="consent"
            name="consent"
            type="checkbox"
            required
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? "consent-error" : undefined}
            className="mt-0.5 size-4 shrink-0 cursor-pointer rounded border-line-strong accent-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          />
          <label htmlFor="consent" className="text-sm text-ink-secondary">
            I agree to apply to this job and share my profile
            {resumes.length > 0 ? " and the selected CV" : ""} with {companyName}.
          </label>
        </div>
        {errors.consent ? (
          <FieldMessage id="consent-error">{errors.consent}</FieldMessage>
        ) : null}
      </div>

      {state.message ? (
        <FormMessage tone={state.status === "error" ? "error" : "notice"}>
          {state.message}
        </FormMessage>
      ) : null}

      <SubmitButton>Apply</SubmitButton>
    </form>
  );
}
