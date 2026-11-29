import * as React from "react";
import { cn } from "@/lib/utils";

/*
 * Form input primitive (docs/DESIGN_SYSTEM.md section 9, "Input, select,
 * textarea"): 36px tall, control radius, line-strong border, surface fill,
 * focus ring in accent, error state by border plus a message below — never a
 * red background.
 */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-md border border-line-strong bg-surface px-3 text-base text-ink",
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

export { Input };
