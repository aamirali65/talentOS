"use client";

import { useActionState } from "react";
import { ExternalLink } from "lucide-react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/forms";
import { deleteCertificationAction } from "../actions";
import type { CertificationEntry } from "../types";
import { formatCertificationDates } from "../validation";
import { CertificationForm } from "./certification-form";

export function CertificationEntryItem({ entry }: { entry: CertificationEntry }) {
  const [state, formAction] = useActionState(deleteCertificationAction, initialFormState);
  const dates = formatCertificationDates(entry.issueDate, entry.expiryDate);

  return (
    <article className="rounded-lg border border-line bg-surface p-6 shadow-raised">
      <h2 className="text-lg font-semibold text-ink">{entry.name}</h2>
      {entry.issuer ? (
        <p className="mt-0.5 text-sm text-ink-secondary">{entry.issuer}</p>
      ) : null}
      {dates ? <p className="mt-1 text-sm text-ink-muted">{dates}</p> : null}
      {entry.credentialUrl ? (
        <a
          href={entry.credentialUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
        >
          View credential
          <ExternalLink aria-hidden className="size-4" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      ) : null}

      <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4">
        <details>
          <summary className="w-fit cursor-pointer text-sm font-medium text-brand hover:underline">
            Edit
          </summary>
          <div className="pt-4">
            <CertificationForm instance={`edit-${entry.id}`} defaults={entry} />
          </div>
        </details>

        <details>
          <summary className="w-fit cursor-pointer text-sm text-negative hover:underline">
            Remove
          </summary>
          <form action={formAction} className="flex flex-col gap-3 pt-3">
            <input type="hidden" name="id" value={entry.id} />
            {state.message ? (
              <FormMessage tone={state.status === "error" ? "error" : "notice"}>
                {state.message}
              </FormMessage>
            ) : null}
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" variant="destructive" size="sm">
                Yes, remove this certification
              </Button>
              <span className="text-sm text-ink-muted">This cannot be undone.</span>
            </div>
          </form>
        </details>
      </div>
    </article>
  );
}
