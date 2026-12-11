/**
 * CV intake rules (task 3.5): the accepted types and the size cap.
 *
 * Kept in a module with no dependencies so a page or a test can state the rule
 * without loading the PDF and Word parsers. `extract.ts` re-exports these and
 * is the module that enforces them; `actions.ts` checks them before upload.
 */

export const CV_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export type CvMimeType = (typeof CV_MIME_TYPES)[number];

export const MAX_CV_BYTES = 5 * 1024 * 1024;

export function isCvMimeType(value: string): value is CvMimeType {
  return (CV_MIME_TYPES as readonly string[]).includes(value);
}
