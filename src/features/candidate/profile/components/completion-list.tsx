import Link from "next/link";
import { Check } from "lucide-react";
import type { CompletionSection } from "../completion";

/**
 * One rendering of the completion engine's sections, used by the dashboard and
 * the profile page (task 3.3.3). Labels, order and points come from
 * `computeCompletion`, so the two pages cannot drift apart again; each row links
 * to the page where that section is filled in.
 */
export function CompletionSectionList({ sections }: { sections: CompletionSection[] }) {
  return (
    <ul className="flex flex-col">
      {sections.map((section) => (
        <li key={section.key}>
          <Link
            href={section.href}
            className="flex items-center justify-between gap-3 border-b border-line py-2 transition-colors duration-150 ease-standard last:border-b-0 hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <span className="flex min-w-0 items-center gap-2 text-sm text-ink">
              {section.done ? (
                <Check aria-hidden className="size-4 shrink-0 text-positive" />
              ) : (
                <span
                  aria-hidden
                  className="size-4 shrink-0 rounded-full border border-line-strong"
                />
              )}
              <span className="truncate">{section.label}</span>
              {section.optional ? (
                <span className="rounded-full bg-sunken px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
                  Optional
                </span>
              ) : null}
            </span>
            <span className="shrink-0 text-xs tabular-nums text-ink-muted">
              {section.earned} / {section.weight}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
