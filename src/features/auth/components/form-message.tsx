import { cn } from "@/lib/utils";

/**
 * Inline field error: the message below the control, caption size, negative
 * tone. The border change comes from `aria-invalid` on the input itself.
 */
export function FieldMessage({ id, children }: { id: string; children: string }) {
  return (
    <p id={id} className="text-sm text-negative">
      {children}
    </p>
  );
}

/**
 * Form-level error or notice. One line, one tone, no icon — the sentence says
 * what happened and what to do.
 */
export function FormMessage({
  tone,
  children,
}: {
  tone: "error" | "notice";
  children: string;
}) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-md border px-3 py-2 text-sm",
        tone === "error"
          ? "border-negative/30 bg-negative/5 text-negative"
          : "border-line bg-sunken text-ink-secondary",
      )}
    >
      {children}
    </p>
  );
}
