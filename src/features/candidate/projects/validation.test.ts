import { describe, expect, it } from "vitest";
import { formatProjectYears, parseProjectForm, parseProjectUrl } from "./validation";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const valid = {
  name: "Ledger service",
  description: "A double-entry ledger with a settlement pipeline.",
  url: "https://github.com/ayesha/ledger",
  start_date: "2022-02-01",
  end_date: "2023-05-31",
};

describe("parseProjectForm", () => {
  it("accepts a complete entry", () => {
    const { values, fieldErrors } = parseProjectForm(form(valid));

    expect(fieldErrors).toEqual({});
    expect(values.name).toBe("Ledger service");
    expect(values.url).toBe("https://github.com/ayesha/ledger");
    expect(values.startDate).toBe("2022-02-01");
    expect(values.endDate).toBe("2023-05-31");
    expect(values.id).toBeNull();
  });

  it("carries an id through for an edit", () => {
    const { values } = parseProjectForm(
      form({ ...valid, id: "9f1c0a3e-0000-4000-8000-000000000000" }),
    );
    expect(values.id).toBe("9f1c0a3e-0000-4000-8000-000000000000");
  });

  it("requires a name", () => {
    const { fieldErrors } = parseProjectForm(form({ name: "  " }));
    expect(fieldErrors.name).toBe("Give the project a name.");
  });

  it("rejects an over-long name", () => {
    const { fieldErrors } = parseProjectForm(form({ name: "x".repeat(161) }));
    expect(fieldErrors.name).toBe("Keep the project name under 160 characters.");
  });

  it("allows an entry with only the name known", () => {
    const { values, fieldErrors } = parseProjectForm(form({ name: "Portfolio" }));
    expect(fieldErrors).toEqual({});
    expect(values.url).toBeNull();
    expect(values.startDate).toBeNull();
    expect(values.endDate).toBeNull();
  });

  it("accepts only one of the two dates", () => {
    const startOnly = parseProjectForm(
      form({ name: "Portfolio", start_date: "2023-01-01" }),
    );
    expect(startOnly.fieldErrors).toEqual({});
    expect(startOnly.values.endDate).toBeNull();

    const endOnly = parseProjectForm(form({ name: "Portfolio", end_date: "2023-06-30" }));
    expect(endOnly.fieldErrors).toEqual({});
    expect(endOnly.values.startDate).toBeNull();
  });

  it("rejects an end date before the start date", () => {
    const { fieldErrors } = parseProjectForm(
      form({ name: "Portfolio", start_date: "2023-01-01", end_date: "2022-01-01" }),
    );
    expect(fieldErrors.end_date).toBe("The end date must be on or after the start date.");
  });

  it("rejects a future start date and an impossible date", () => {
    const nextYear = new Date().getUTCFullYear() + 1;
    expect(
      parseProjectForm(form({ name: "Portfolio", start_date: `${nextYear}-01-01` }))
        .fieldErrors.start_date,
    ).toBe("The start date cannot be in the future.");
    expect(
      parseProjectForm(form({ name: "Portfolio", start_date: "2023-02-30" })).fieldErrors
        .start_date,
    ).toBe("Enter a real date, such as 2023-01-01.");
  });

  it("stores a scheme-less link with https", () => {
    const { values } = parseProjectForm(
      form({ name: "Portfolio", url: "example.com/work" }),
    );
    expect(values.url).toBe("https://example.com/work");
  });

  it("refuses a link that is not http or https", () => {
    expect(parseProjectUrl("javascript:alert(1)")).toBeNull();
    expect(parseProjectUrl("ftp://example.com/file")).toBeNull();
    expect(parseProjectUrl("not a link")).toBeNull();
    expect(parseProjectUrl("localhost:3000")).toBeNull();
  });
});

describe("formatProjectYears", () => {
  it("shows a range when both dates are present", () => {
    expect(formatProjectYears("2022-02-01", "2023-05-31")).toBe("2022 – 2023");
  });

  it("says Since when only the start is known", () => {
    expect(formatProjectYears("2024-03-01", null)).toBe("Since 2024");
  });

  it("says Completed when only the end is known", () => {
    expect(formatProjectYears(null, "2023-05-31")).toBe("Completed 2023");
  });

  it("returns null when neither date is known", () => {
    expect(formatProjectYears(null, null)).toBeNull();
  });
});
