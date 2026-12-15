import { describe, expect, it } from "vitest";
import {
  EMAIL_PLACEHOLDER,
  LINK_PLACEHOLDER,
  PHONE_PLACEHOLDER,
  redactContacts,
} from "./redact";

/*
 * Task 8.1, finding S-8: the CV text is forwarded to the AI provider, and this
 * is what stops the candidate's contact details going with it. The date cases
 * matter as much as the contact cases: over-redacting an experience section
 * would silently cost the extraction its dates.
 */
describe("redactContacts", () => {
  it("removes email addresses", () => {
    const text = "Jane Doe\nEmail: Jane.Doe+Jobs@example.co.uk\nWorked at Acme.";
    const redacted = redactContacts(text);

    expect(redacted).toContain(EMAIL_PLACEHOLDER);
    expect(redacted).not.toMatch(/@example/);
    expect(redacted).toContain("Worked at Acme.");
  });

  it("removes phone numbers in the forms CVs use", () => {
    for (const phone of [
      "+44 20 7946 0958",
      "(555) 123-4567",
      "555-123-4567",
      "5551234567",
      "+1 555 123 4567",
      "07946 095876",
    ]) {
      const redacted = redactContacts(`Tel: ${phone}\nExperience`);
      expect(redacted, phone).toBe(`Tel: ${PHONE_PLACEHOLDER}\nExperience`);
    }
  });

  it("removes links, with and without a scheme", () => {
    const redacted = redactContacts(
      "Portfolio: https://jane.dev/work\nLinkedIn: www.linkedin.com/in/jane",
    );

    expect(redacted).toBe(
      `Portfolio: ${LINK_PLACEHOLDER}\nLinkedIn: ${LINK_PLACEHOLDER}`,
    );
  });

  it("keeps experience dates and the rest of the document", () => {
    const text = [
      "Senior Engineer, Acme Ltd, 2019 - 2021",
      "Analyst, Beta, 01.2019 - 12.2021",
      "University of Leeds, 2015 - 2018",
      "Skills: TypeScript, PostgreSQL",
    ].join("\n");

    expect(redactContacts(text)).toBe(text);
    expect(redactContacts(text)).not.toContain(PHONE_PLACEHOLDER);
  });

  it("keeps a month start such as 2021-03 intact", () => {
    const text = "Acme, 2021-03 to 2023-06";
    expect(redactContacts(text)).toBe(text);
  });

  it("is total: any string in, a string out", () => {
    for (const value of ["", " ", "no contacts here", "!!!!", "1".repeat(400)]) {
      expect(typeof redactContacts(value)).toBe("string");
    }
  });
});
