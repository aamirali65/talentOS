"use client";

import { useActionState, useEffect, useRef } from "react";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initialFormState } from "@/lib/forms";
import { saveCertificationAction } from "../actions";
import type { CertificationEntry } from "../types";

/**
 * One form for adding and editing: a saved entry arrives as `defaults` and
 * carries its id in a hidden field, which turns the Server Action's insert into
 * an update.
 */
export function CertificationForm({
  instance,
  defaults,
  onSaved,
}: {
  /** Prefix for element ids, because several forms share a page. */
  instance: string;
  defaults?: CertificationEntry;
  onSaved?: () => void;
}) {
  const [state, formAction] = useActionState(saveCertificationAction, initialFormState);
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
        <Label htmlFor={id("name")}>Certificate name</Label>
        <Input
          id={id("name")}
          name="name"
          type="text"
          defaultValue={defaults?.name ?? ""}
          placeholder="AWS Certified Solutions Architect"
          aria-invalid={fieldErrors.name ? true : undefined}
          aria-describedby={fieldErrors.name ? id("name-error") : undefined}
        />
        {fieldErrors.name ? (
          <FieldMessage id={id("name-error")}>{fieldErrors.name}</FieldMessage>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={id("issuer")}>Issuer</Label>
        <Input
          id={id("issuer")}
          name="issuer"
          type="text"
          defaultValue={defaults?.issuer ?? ""}
          placeholder="Amazon Web Services"
          aria-invalid={fieldErrors.issuer ? true : undefined}
          aria-describedby={fieldErrors.issuer ? id("issuer-error") : undefined}
        />
        {fieldErrors.issuer ? (
          <FieldMessage id={id("issuer-error")}>{fieldErrors.issuer}</FieldMessage>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={id("issue_date")}>Issued</Label>
          <Input
            id={id("issue_date")}
            name="issue_date"
            type="date"
            defaultValue={defaults?.issueDate ?? ""}
            aria-invalid={fieldErrors.issue_date ? true : undefined}
            aria-describedby={fieldErrors.issue_date ? id("issue_date-error") : undefined}
          />
          {fieldErrors.issue_date ? (
            <FieldMessage id={id("issue_date-error")}>
              {fieldErrors.issue_date}
            </FieldMessage>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={id("expiry_date")}>Expires</Label>
          <Input
            id={id("expiry_date")}
            name="expiry_date"
            type="date"
            defaultValue={defaults?.expiryDate ?? ""}
            aria-invalid={fieldErrors.expiry_date ? true : undefined}
            aria-describedby={
              fieldErrors.expiry_date
                ? `${id("expiry_date-hint")} ${id("expiry_date-error")}`
                : id("expiry_date-hint")
            }
          />
          <p id={id("expiry_date-hint")} className="text-sm text-ink-muted">
            Optional. Leave blank if it does not expire.
          </p>
          {fieldErrors.expiry_date ? (
            <FieldMessage id={id("expiry_date-error")}>
              {fieldErrors.expiry_date}
            </FieldMessage>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={id("credential_url")}>Credential link</Label>
        <Input
          id={id("credential_url")}
          name="credential_url"
          type="text"
          inputMode="url"
          autoComplete="url"
          defaultValue={defaults?.credentialUrl ?? ""}
          placeholder="https://example.com/verify"
          aria-invalid={fieldErrors.credential_url ? true : undefined}
          aria-describedby={
            fieldErrors.credential_url
              ? `${id("credential_url-hint")} ${id("credential_url-error")}`
              : id("credential_url-hint")
          }
        />
        <p id={id("credential_url-hint")} className="text-sm text-ink-muted">
          Optional. A page where the certificate can be verified.
        </p>
        {fieldErrors.credential_url ? (
          <FieldMessage id={id("credential_url-error")}>
            {fieldErrors.credential_url}
          </FieldMessage>
        ) : null}
      </div>

      <div className="flex items-center gap-3">
        <SubmitButton className="w-auto">
          {isEdit ? "Save changes" : "Add certification"}
        </SubmitButton>
      </div>
    </form>
  );
}
