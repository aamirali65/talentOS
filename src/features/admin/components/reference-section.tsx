"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initialFormState } from "@/lib/forms";
import { REFERENCE_KIND_LABEL, usageLabel, type ReferenceKind } from "../reference";
import {
  createReferenceAction,
  deleteReferenceAction,
  updateReferenceAction,
} from "../reference-actions";

export type ReferenceItem = {
  id: string;
  name: string;
  slug: string | null;
  category: string | null;
  usedBy: number;
};

type SectionProps = {
  kind: ReferenceKind;
  title: string;
  description: string;
  items: ReferenceItem[];
  /** Industries and job categories carry a slug; skills do not. */
  showSlug: boolean;
  /** Skills carry an optional category; the other two do not. */
  showCategory: boolean;
};

type RowProps = {
  kind: ReferenceKind;
  item: ReferenceItem;
  showCategory: boolean;
};

function ReferenceRow({ kind, item, showCategory }: RowProps) {
  const [updateState, updateAction] = useActionState(
    updateReferenceAction,
    initialFormState,
  );
  const [deleteState, deleteAction] = useActionState(
    deleteReferenceAction,
    initialFormState,
  );

  const nameId = `name-${kind}-${item.id}`;
  const categoryId = `category-${kind}-${item.id}`;

  return (
    <li className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="text-sm font-medium text-ink">{item.name}</span>
        <span className="flex flex-wrap items-baseline gap-x-3 text-xs text-ink-muted">
          {item.slug ? <code className="font-mono">{item.slug}</code> : null}
          {item.category ? <span>{item.category}</span> : null}
        </span>
      </div>

      <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
        <details className="min-w-0">
          <summary className="w-fit cursor-pointer text-sm font-medium text-brand hover:underline">
            Edit
          </summary>
          <form action={updateAction} className="mt-3 flex flex-col gap-3">
            <input type="hidden" name="kind" value={kind} />
            <input type="hidden" name="id" value={item.id} />
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Label htmlFor={nameId}>Name</Label>
                <Input
                  id={nameId}
                  name="name"
                  defaultValue={item.name}
                  required
                  maxLength={80}
                />
              </div>
              {showCategory ? (
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <Label htmlFor={categoryId}>Category (optional)</Label>
                  <Input
                    id={categoryId}
                    name="category"
                    defaultValue={item.category ?? ""}
                    maxLength={60}
                  />
                </div>
              ) : null}
              <Button type="submit" variant="outline" size="sm">
                Save
              </Button>
            </div>
            {updateState.message ? (
              <FormMessage tone={updateState.status === "error" ? "error" : "notice"}>
                {updateState.message}
              </FormMessage>
            ) : null}
          </form>
        </details>

        {item.usedBy > 0 ? (
          // The delete guard in the action re-checks this; the control is not
          // offered because it could only fail.
          <p className="text-sm text-ink-muted">{usageLabel(kind, item.usedBy)}</p>
        ) : (
          <details>
            <summary className="w-fit cursor-pointer text-sm text-negative hover:underline">
              Remove
            </summary>
            <form action={deleteAction} className="mt-3 flex flex-col gap-3">
              <input type="hidden" name="kind" value={kind} />
              <input type="hidden" name="id" value={item.id} />
              {deleteState.message ? (
                <FormMessage tone={deleteState.status === "error" ? "error" : "notice"}>
                  {deleteState.message}
                </FormMessage>
              ) : null}
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" variant="destructive" size="sm">
                  Yes, remove it
                </Button>
                <span className="text-sm text-ink-muted">This cannot be undone.</span>
              </div>
            </form>
          </details>
        )}
      </div>
    </li>
  );
}

export function ReferenceSection({
  kind,
  title,
  description,
  items,
  showSlug,
  showCategory,
}: SectionProps) {
  const [createState, createAction] = useActionState(
    createReferenceAction,
    initialFormState,
  );

  const singular = REFERENCE_KIND_LABEL[kind].toLowerCase();
  const nameId = `new-name-${kind}`;
  const slugId = `new-slug-${kind}`;
  const categoryId = `new-category-${kind}`;

  return (
    <section className="rounded-lg border border-line bg-surface p-5 shadow-raised">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-lg font-semibold text-ink">{title}</h2>
        <span className="text-sm text-ink-muted tabular-nums">
          {items.length} {items.length === 1 ? singular : `${singular}s`}
        </span>
      </div>
      <p className="mt-1 max-w-2xl text-sm text-ink-secondary">{description}</p>

      <form
        action={createAction}
        className="mt-4 flex flex-col gap-3 border-t border-line pt-4"
      >
        <input type="hidden" name="kind" value={kind} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Label htmlFor={nameId}>Name</Label>
            <Input
              id={nameId}
              name="name"
              required
              maxLength={80}
              placeholder={`Add a ${singular}`}
            />
          </div>
          {showSlug ? (
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Label htmlFor={slugId}>Slug (optional)</Label>
              <Input
                id={slugId}
                name="slug"
                maxLength={64}
                placeholder="Generated from the name"
              />
            </div>
          ) : null}
          {showCategory ? (
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Label htmlFor={categoryId}>Category (optional)</Label>
              <Input
                id={categoryId}
                name="category"
                maxLength={60}
                placeholder="Frontend, Data, People"
              />
            </div>
          ) : null}
          <Button type="submit" size="sm">
            Add {singular}
          </Button>
        </div>
        {createState.message ? (
          <FormMessage tone={createState.status === "error" ? "error" : "notice"}>
            {createState.message}
          </FormMessage>
        ) : null}
      </form>

      {items.length === 0 ? (
        <p className="mt-4 border-t border-line pt-4 text-sm text-ink-secondary">
          Nothing here yet. Add the first {singular} above.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-line border-t border-line pt-1">
          {items.map((item) => (
            <ReferenceRow
              key={item.id}
              kind={kind}
              item={item}
              showCategory={showCategory}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
