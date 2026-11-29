import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Form label (docs/DESIGN_SYSTEM.md section 9): sits above the field, title-3,
 * ink-secondary. A placeholder is not a label, so every input has one of these.
 */
function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn("text-base font-medium text-ink-secondary", className)}
      {...props}
    />
  );
}

export { Label };
