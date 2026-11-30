import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Multi-line input (docs/DESIGN_SYSTEM.md §9). Same border, radius and focus
 * treatment as the single-line input, 96px minimum height on the 4px grid.
 */
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "min-h-24 w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-base text-ink",
        "outline-none placeholder:text-ink-muted",
        "transition-[border-color,box-shadow] duration-150 ease-standard",
        "focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:cursor-not-allowed disabled:opacity-40",
        "aria-invalid:border-negative aria-invalid:ring-2 aria-invalid:ring-negative/20",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
