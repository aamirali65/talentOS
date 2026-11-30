import { cn } from "@/lib/utils";

const WIDTHS = [92, 68, 84, 54, 76, 62, 88, 46];

/**
 * A miniature of the CV: the heading bar plus text lines. It is drawn from the
 * extracted text's shape rather than the file, so it needs no PDF renderer and
 * no second request. While the file is being read, the `cv-scan` hairline
 * sweeps down it (globals.css), and the same styles hold still when the reader
 * prefers reduced motion.
 */
export function CvThumbnail({
  preview,
  scanning,
}: {
  preview: string;
  scanning: boolean;
}) {
  const filled = preview.trim().length > 0;

  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col gap-1.5 overflow-hidden bg-white p-2.5",
        scanning && "cv-scan",
      )}
    >
      <span className="mb-0.5 h-1.5 w-2/3 rounded-full bg-ink/30" />
      {WIDTHS.map((width, index) => (
        <span
          key={index}
          className={cn("h-1 rounded-full", filled ? "bg-line-strong" : "bg-sunken")}
          style={{ width: `${width}%` }}
        />
      ))}
    </div>
  );
}
