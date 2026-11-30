"use client";

import { Loader2 } from "lucide-react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Submit button that stays the same width while the action runs: the label does
 * not change, a 16px spinner takes the leading icon slot
 * (docs/DESIGN_SYSTEM.md §9, "Button").
 */
export function SubmitButton({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      size="lg"
      className={cn("w-full", className)}
      aria-busy={pending}
      aria-disabled={pending}
    >
      {pending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : null}
      {children}
    </Button>
  );
}
