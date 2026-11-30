import { PDFDocument, StandardFonts } from "pdf-lib";

/**
 * A small, real PDF built in the test process, so the upload path is exercised
 * with actual bytes rather than a fixture committed to the repository. The text
 * is laid out the way the parser expects a CV to be.
 */
export const CV_LINES = [
  "Ayesha Khan",
  "ayesha.khan@example.com | +92 300 1234567",
  "Lahore, Pakistan",
  "",
  "Profile",
  "Backend engineer with five years building payment systems.",
  "",
  "Work Experience",
  "Senior Backend Engineer | Northwind Payments | Mar 2021 - Present",
  "Software Engineer | Acme Corp | Jan 2019 - Feb 2021",
  "",
  "Education",
  "BSc Computer Science",
  "University of the Punjab",
  "2015 - 2019",
  "",
  "Skills",
  "TypeScript, PostgreSQL, Go, Docker",
];

export async function buildCvPdf(): Promise<Buffer> {
  const document = await PDFDocument.create();
  const page = document.addPage([595, 842]);
  const font = await document.embedFont(StandardFonts.Helvetica);

  let y = 790;
  for (const line of CV_LINES) {
    page.drawText(line, { x: 50, y, size: 11, font });
    y -= 17;
  }

  return Buffer.from(await document.save());
}
