"use client";

import { useActionState, useEffect, useRef } from "react";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { initialFormState } from "@/lib/forms";
import { saveEducationAction } from "../actions";
import type { EducationEntry } from "../types";

/**
 * One form for adding and editing: a saved entry arrives as `defaults` and
 * carries its id in a hidden field, which turns the Server Action's insert into
 * an update.
 */
export function EducationForm({
  instance,
  defaults,
  onSaved,
}: {
  /** Prefix for element ids, because several forms share a page. */
  instance: string;
  defaults?: EducationEntry;
  onSaved?: () => void;
}) {
  const [state, formAction] = useActionState(saveEducationAction, initialFormState);
  const fieldErrors = state.fieldErrors ?? {};
  const formRef = useRef<HTMLFormElement>(null);
  const isEdit = Boolean(defaults);

  // A new entry clears itself after a successful save, so pressing save twice
  // does not create the same entry twice.
  useEffect(() => {
    if (isEdit || state.status !== "notice") return;
    formRef.current?.reset();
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

      <div className="flex flex-col gap-2">
        <Label htmlFor={id("institution")}>School or university</Label>
        <Input
          id={id("institution")}
          name="institution"
          type="text"
          autoComplete="organization"
          defaultValue={defaults?.institution ?? ""}
          aria-invalid={fieldErrors.institution ? true : undefined}
          aria-describedby={fieldErrors.institution ? id("institution-error") : undefined}
        />
        {fieldErrors.institution ? (
          <FieldMessage id={id("institution-error")}>
            {fieldErrors.institution}
          </FieldMessage>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={id("degree")}>Degree</Label>
          <Input
            id={id("degree")}
            name="degree"
            type="text"
            defaultValue={defaults?.degree ?? ""}
            placeholder="BSc Computer Science"
            aria-invalid={fieldErrors.degree ? true : undefined}
            aria-describedby={fieldErrors.degree ? id("degree-error") : undefined}
          />
          {fieldErrors.degree ? (
            <FieldMessage id={id("degree-error")}>{fieldErrors.degree}</FieldMessage>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={id("field_of_study")}>Field of study</Label>
          <Input
            id={id("field_of_study")}
            name="field_of_study"
            type="text"
            defaultValue={defaults?.fieldOfStudy ?? ""}
            placeholder="Computer Science"
            aria-invalid={fieldErrors.field_of_study ? true : undefined}
            aria-describedby={
              fieldErrors.field_of_study ? id("field_of_study-error") : undefined
            }
          />
          {fieldErrors.field_of_study ? (
            <FieldMessage id={id("field_of_study-error")}>
              {fieldErrors.field_of_study}
            </FieldMessage>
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
            defaultValue={defaults?.endDate ?? ""}
            aria-invalid={fieldErrors.end_date ? true : undefined}
            aria-describedby={fieldErrors.end_date ? id("end_date-error") : undefined}
          />
          {fieldErrors.end_date ? (
            <FieldMessage id={id("end_date-error")}>{fieldErrors.end_date}</FieldMessage>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:max-w-48">
        <Label htmlFor={id("grade")}>Grade</Label>
        <Input
          id={id("grade")}
          name="grade"
          type="text"
          defaultValue={defaults?.grade ?? ""}
          placeholder="First class"
          aria-invalid={fieldErrors.grade ? true : undefined}
          aria-describedby={fieldErrors.grade ? id("grade-error") : undefined}
        />
        {fieldErrors.grade ? (
          <FieldMessage id={id("grade-error")}>{fieldErrors.grade}</FieldMessage>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={id("description")}>What you studied</Label>
        <Textarea
          id={id("description")}
          name="description"
          rows={3}
          defaultValue={defaults?.description ?? ""}
          placeholder="Thesis, notable modules, or the result you are proud of."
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
          {isEdit ? "Save changes" : "Add education"}
        </SubmitButton>
      </div>
    </form>
  );
}
