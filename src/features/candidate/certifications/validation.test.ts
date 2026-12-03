import { describe, expect, it } from "vitest";
import { formatCertificationDates, parseCertificationForm } from "./validation";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const valid = {
  name: "AWS Certified Solutions Architect",
  issuer: "Amazon Web Services",
  issue_date: "2023-06-15",
  expiry_date: "2026-06-15",
  credential_url: "https://aws.amazon.com/verification",
};

describe("parseCertificationForm", () => {
  it("accepts a complete entry", () => {
    const { values, fieldErrors } = parseCertificationForm(form(valid));

    expect(fieldErrors).toEqual({});
    expect(values.name).toBe("AWS Certified Solutions Architect");
    expect(values.issuer).toBe("Amazon Web Services");
    expect(values.issueDate).toBe("2023-06-15");
    expect(values.expiryDate).toBe("2026-06-15");
    expect(values.credentialUrl).toBe("https://aws.amazon.com/verification");
    expect(values.id).toBeNull();
  });

  it("carries an id through for an edit", () => {
    const { values } = parseCertificationForm(
      form({ ...valid, id: "9f1c0a3e-0000-4000-8000-000000000000" }),
    );
    expect(values.id).toBe("9f1c0a3e-0000-4000-8000-000000000000");
  });

  it("requires a name", () => {
    const { fieldErrors } = parseCertificationForm(form({ name: "  " }));
    expect(fieldErrors.name).toBe("Give the certificate a name.");
  });

  it("rejects an over-long name", () => {
    const { fieldErrors } = parseCertificationForm(form({ name: "x".repeat(161) }));
    expect(fieldErrors.name).toBe("Keep the certificate name under 160 characters.");
  });

  it("allows an entry with only the name known", () => {
    const { values, fieldErrors } = parseCertificationForm(form({ name: "First aid" }));
    expect(fieldErrors).toEqual({});
    expect(values.issuer).toBeNull();
    expect(values.issueDate).toBeNull();
    expect(values.expiryDate).toBeNull();
    expect(values.credentialUrl).toBeNull();
  });

  it("keeps the issuer optional and bounds its length", () => {
    const empty = parseCertificationForm(form({ name: "First aid", issuer: "   " }));
    expect(empty.values.issuer).toBeNull();

    const long = parseCertificationForm(
      form({ name: "First aid", issuer: "x".repeat(161) }),
    );
    expect(long.fieldErrors.issuer).toBe("Issuer must be under 160 characters.");
  });

  it("normalises a scheme-less credential link", () => {
    const { values } = parseCertificationForm(
      form({ name: "First aid", credential_url: "example.com/verify" }),
    );
    expect(values.credentialUrl).toBe("https://example.com/verify");
  });

  it("refuses a link that is not http(s) with a real host", () => {
    for (const bad of [
      "javascript:alert(1)",
      "ftp://example.com/file",
      "not a link",
      "localhost:3000",
    ]) {
      const { fieldErrors } = parseCertificationForm(
        form({ name: "First aid", credential_url: bad }),
      );
      expect(fieldErrors.credential_url, bad).toBe(
        "Enter a link like https://example.com/verify.",
      );
    }
  });

  it("rejects an over-long credential link", () => {
    const { fieldErrors } = parseCertificationForm(
      form({
        name: "First aid",
        credential_url: `https://example.com/${"a".repeat(500)}`,
      }),
    );
    expect(fieldErrors.credential_url).toBe("Keep the link under 500 characters.");
  });

  it("refuses a date that is not a real calendar day", () => {
    const { fieldErrors } = parseCertificationForm(
      form({ name: "First aid", issue_date: "2023-02-30" }),
    );
    expect(fieldErrors.issue_date).toBe("Enter a real date, such as 2024-03-01.");
  });

  it("refuses an issue date in the future or too far back", () => {
    const future = parseCertificationForm(
      form({ name: "First aid", issue_date: "2999-01-01" }),
    );
    expect(future.fieldErrors.issue_date).toBe(
      "A certificate cannot be issued in the future.",
    );

    const old = parseCertificationForm(
      form({ name: "First aid", issue_date: "1949-12-31" }),
    );
    expect(old.fieldErrors.issue_date).toBe("That date is too far back.");
  });

  it("refuses an expiry before the issue date", () => {
    const { fieldErrors } = parseCertificationForm(
      form({ name: "First aid", issue_date: "2023-06-15", expiry_date: "2023-06-14" }),
    );
    expect(fieldErrors.expiry_date).toBe(
      "The expiry date must be on or after the issue date.",
    );
  });

  it("accepts an expiry on the issue date or in the past", () => {
    const sameDay = parseCertificationForm(
      form({ name: "First aid", issue_date: "2023-06-15", expiry_date: "2023-06-15" }),
    );
    expect(sameDay.fieldErrors).toEqual({});

    const expired = parseCertificationForm(
      form({ name: "First aid", issue_date: "2020-01-01", expiry_date: "2021-01-01" }),
    );
    expect(expired.fieldErrors).toEqual({});
    expect(expired.values.expiryDate).toBe("2021-01-01");
  });
});

describe("formatCertificationDates", () => {
  const today = "2026-12-03";

  it("shows both dates", () => {
    expect(formatCertificationDates("2023-06-15", "2026-06-15", today)).toBe(
      "Issued Jun 2023 · Expired Jun 2026",
    );
  });

  it("shows a live expiry as Expires", () => {
    expect(formatCertificationDates("2023-06-15", "2027-06-15", today)).toBe(
      "Issued Jun 2023 · Expires Jun 2027",
    );
  });

  it("shows the issue date alone", () => {
    expect(formatCertificationDates("2023-06-15", null, today)).toBe("Issued Jun 2023");
  });

  it("shows a future expiry as Expires", () => {
    expect(formatCertificationDates(null, "2027-01-01", today)).toBe("Expires Jan 2027");
  });

  it("shows a past expiry as Expired", () => {
    expect(formatCertificationDates("2020-01-01", "2021-01-01", today)).toBe(
      "Issued Jan 2020 · Expired Jan 2021",
    );
  });

  it("returns null when neither date is known", () => {
    expect(formatCertificationDates(null, null, today)).toBeNull();
  });
});
