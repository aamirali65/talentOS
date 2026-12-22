"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/lib/forms";
import { deleteCvAction, setPrimaryCvAction } from "../actions";
import type { CvVersion } from "../types";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * The candidate's CV history (task 4.6): every upload with its version, the
 * current one marked, a control to make another current, and a remove action.
 * Both actions revalidate the page, so the list updates from the database.
 */
export function CvVersionList({ versions }: { versions: CvVersion[] }) {
  const [primaryState, primaryAction, primaryPending] = useActionState(
    setPrimaryCvAction,
    initialFormState,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    deleteCvAction,
    initialFormState,
  );

  if (versions.length === 0) return null;

  return (
    <section
      aria-labelledby="cv-versions-heading"
      className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-raised"
    >
      <div className="flex flex-col gap-1">
        <h2 id="cv-versions-heading" className="text-lg font-semibold text-ink">
          CV versions
        </h2>
        <p className="text-sm text-ink-secondary">
          Every CV you have uploaded. The current one is preselected when you apply, and
          you can pick another for a single application.
        </p>
      </div>

      {primaryState.message ? (
        <FormMessage tone={primaryState.status === "error" ? "error" : "notice"}>
          {primaryState.message}
        </FormMessage>
      ) : null}
      {deleteState.message ? (
        <FormMessage tone={deleteState.status === "error" ? "error" : "notice"}>
          {deleteState.message}
        </FormMessage>
      ) : null}

      <ul className="divide-y divide-line overflow-hidden rounded-md border border-line">
        {versions.map((entry) => (
          <li
            key={entry.id}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-3"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{entry.fileName}</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Version {entry.version} - {formatSize(entry.sizeBytes)} - Uploaded{" "}
                {formatDate(entry.createdAt)}
              </p>
            </div>

            {entry.isPrimary ? (
              <p className="flex items-center gap-1.5 text-sm font-medium text-positive">
                <span aria-hidden className="size-2 rounded-full bg-positive" />
                Current
              </p>
            ) : (
              <form action={primaryAction}>
                <input type="hidden" name="resume_id" value={entry.id} />
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  disabled={primaryPending || deletePending}
                >
                  {primaryPending ? (
                    <Loader2 aria-hidden className="size-4 animate-spin" />
                  ) : null}
                  Make current
                </Button>
              </form>
            )}

            <form
              action={deleteAction}
              onSubmit={(event) => {
                if (!window.confirm(`Remove ${entry.fileName}? This cannot be undone.`)) {
                  event.preventDefault();
                }
              }}
            >
              <input type="hidden" name="resume_id" value={entry.id} />
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                className="text-negative hover:text-negative"
                disabled={deletePending || primaryPending}
              >
                {deletePending ? (
                  <Loader2 aria-hidden className="size-4 animate-spin" />
                ) : null}
                Remove
              </Button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}
