import "server-only";

/**
 * Text extraction for CV files (task 3.5). Server only: both libraries read
 * bytes, and neither belongs in a client bundle.
 *
 * PDFs are read with the current pdfjs-dist rather than the 2018 build that
 * ships inside `pdf-parse`, which fails on modern PDFs (object streams, newer
 * Flate dictionaries). A PDF must contain a text layer; a photographed CV is
 * rejected with a readable message rather than parsed into an empty draft.
 * OCR is a separate decision and would need a provider.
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

export function extensionFor(mimeType: CvMimeType): "pdf" | "docx" {
  return mimeType === "application/pdf" ? "pdf" : "docx";
}

export async function extractCvText(
  buffer: Buffer,
  mimeType: CvMimeType,
): Promise<string> {
  if (mimeType === CV_MIME_TYPES[1]) {
    const mammoth = await import("mammoth");
    const { value } = await mammoth.extractRawText({ buffer });
    return value;
  }

  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    disableFontFace: true,
  });

  try {
    const pdf = await task.promise;
    let text = "";
    let lastY: number | null = null;

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();

      for (const item of content.items) {
        if (!("str" in item)) continue;

        // `hasEOL` is not always set: some PDFs emit a whole page as one run,
        // which merged headings, bullets and the line after them into a single
        // "role". A baseline that moves by more than part of the glyph height
        // is a new line even when the file does not say so.
        const y = item.transform[5];
        if (lastY !== null && Math.abs(y - lastY) > Math.max(2, item.height * 0.4)) {
          text += "\n";
        }

        text += item.str + (item.hasEOL ? "\n" : " ");
        lastY = y;
      }
      text += "\n";
    }

    return text;
  } finally {
    await task.destroy();
  }
}

/** True when the extraction is too short to be a CV rather than an image-only
 *  PDF or a broken file. */
export function looksEmpty(text: string): boolean {
  return text.replace(/\s+/g, " ").trim().length < 40;
}
