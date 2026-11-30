import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/**
 * Shared frame for the auth screens: one card, one heading, one primary action
 * (docs/DESIGN_SYSTEM.md section 9, "Card").
 */
export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/"
        className="flex w-fit items-center gap-1.5 text-sm text-ink-secondary underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Back to home
      </Link>
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-ink">{title}</h1>
        <p className="text-base text-ink-secondary">{description}</p>
      </header>
      <div className="rounded-lg border border-line bg-surface p-6 shadow-raised">
        {children}
      </div>
      {footer ? <div className="text-sm text-ink-secondary">{footer}</div> : null}
    </div>
  );
}
