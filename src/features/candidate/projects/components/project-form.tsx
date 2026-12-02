"use client";

import { useActionState, useEffect, useRef } from "react";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { initialFormState } from "@/lib/forms";
import { saveProjectAction } from "../actions";
import type { ProjectEntry } from "../types";

/**
 * One form for adding and editing: a saved entry arrives as `defaults` and
 * carries its id in a hidden field, which turns the Server Action's insert into
 * an update.
 */
export function ProjectForm({
  instance,
  defaults,
  onSaved,
}: {
  /** Prefix for element ids, because several forms share a page. */
  instance: string;
  defaults?: ProjectEntry;
  onSaved?: () => void;
}) {
  const [state, formAction] = useActionState(saveProjectAction, initialFormState);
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
        <Label htmlFor={id("name")}>Project name</Label>
        <Input
          id={id("name")}
          name="name"
          type="text"
          defaultValue={defaults?.name ?? ""}
          placeholder="Ledger service"
          aria-invalid={fieldErrors.name ? true : undefined}
          aria-describedby={fieldErrors.name ? id("name-error") : undefined}
        />
        {fieldErrors.name ? (
          <FieldMessage id={id("name-error")}>{fieldErrors.name}</FieldMessage>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={id("url")}>Link</Label>
        <Input
          id={id("url")}
          name="url"
          type="text"
          inputMode="url"
          autoComplete="url"
          defaultValue={defaults?.url ?? ""}
          placeholder="https://github.com/you/project"
          aria-invalid={fieldErrors.url ? true : undefined}
          aria-describedby={
            fieldErrors.url ? `${id("url-hint")} ${id("url-error")}` : id("url-hint")
          }
        />
        <p id={id("url-hint")} className="text-sm text-ink-muted">
          Optional. A repository or a live demo.
        </p>
        {fieldErrors.url ? (
          <FieldMessage id={id("url-error")}>{fieldErrors.url}</FieldMessage>
        ) : null}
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

      <div className="flex flex-col gap-2">
        <Label htmlFor={id("description")}>What it is</Label>
        <Textarea
          id={id("description")}
          name="description"
          rows={4}
          defaultValue={defaults?.description ?? ""}
          placeholder="What you built, the part you owned, and the result."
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
          {isEdit ? "Save changes" : "Add project"}
        </SubmitButton>
      </div>
    </form>
  );
}
