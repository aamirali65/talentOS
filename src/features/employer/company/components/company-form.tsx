"use client";

import { useActionState } from "react";
import { FieldMessage, FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { initialFormState } from "@/lib/forms";
import { saveCompanyAction } from "../actions";
import type { CompanyValues } from "../validation";

export function CompanyForm({ defaults }: { defaults: CompanyValues }) {
  const [state, formAction] = useActionState(saveCompanyAction, initialFormState);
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
          <h2 className="text-lg font-semibold text-ink">Company details</h2>
          <p className="text-sm text-ink-secondary">
            Shown on the jobs you publish.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Company name</Label>
          <Input
            id="name"
            name="name"
            type="text"
            autoComplete="organization"
            defaultValue={defaults.name}
            required
            aria-invalid={fieldErrors.name ? true : undefined}
            aria-describedby={fieldErrors.name ? "name-error" : undefined}
          />
          {fieldErrors.name ? (
            <FieldMessage id="name-error">{fieldErrors.name}</FieldMessage>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="website">Website</Label>
            <Input
              id="website"
              name="website"
              type="url"
              inputMode="url"
              defaultValue={defaults.website ?? ""}
              placeholder="https://example.com"
              aria-invalid={fieldErrors.website ? true : undefined}
              aria-describedby={fieldErrors.website ? "website-error" : "website-hint"}
            />
            {fieldErrors.website ? (
              <FieldMessage id="website-error">{fieldErrors.website}</FieldMessage>
            ) : (
              <p id="website-hint" className="text-sm text-ink-muted">
                Include http or https.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="size">Company size</Label>
            <Input
              id="size"
              name="size"
              type="text"
              defaultValue={defaults.size ?? ""}
              placeholder="11-50"
              aria-invalid={fieldErrors.size ? true : undefined}
              aria-describedby={fieldErrors.size ? "size-error" : undefined}
            />
            {fieldErrors.size ? (
              <FieldMessage id="size-error">{fieldErrors.size}</FieldMessage>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="location">Location</Label>
          <Input
            id="location"
            name="location"
            type="text"
            autoComplete="address-level2"
            defaultValue={defaults.location ?? ""}
            aria-invalid={fieldErrors.location ? true : undefined}
            aria-describedby={fieldErrors.location ? "location-error" : undefined}
          />
          {fieldErrors.location ? (
            <FieldMessage id="location-error">{fieldErrors.location}</FieldMessage>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            name="description"
            rows={5}
            defaultValue={defaults.description ?? ""}
            placeholder="What your company does and who you hire."
            aria-invalid={fieldErrors.description ? true : undefined}
            aria-describedby={
              fieldErrors.description ? "description-error" : "description-hint"
            }
          />
          {fieldErrors.description ? (
            <FieldMessage id="description-error">{fieldErrors.description}</FieldMessage>
          ) : (
            <p id="description-hint" className="text-sm text-ink-muted">
              Up to 2000 characters. Plain text.
            </p>
          )}
        </div>
      </section>

      <div className="flex items-center gap-4 border-t border-line pt-6">
        <SubmitButton className="w-auto">Save company profile</SubmitButton>
      </div>
    </form>
  );
}
