import { describe, expect, it } from "vitest";
import { formatEducationYears, parseEducationForm } from "./validation";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const valid = {
  institution: "University of Engineering and Technology",
  degree: "BSc Computer Science",
  field_of_study: "Computer Science",
  start_date: "2017-09-01",
  end_date: "2021-06-30",
  grade: "First class",
  description: "Final year project on distributed payments.",
};

describe("parseEducationForm", () => {
  it("accepts a complete entry", () => {
    const { values, fieldErrors } = parseEducationForm(form(valid));

    expect(fieldErrors).toEqual({});
    expect(values.institution).toBe("University of Engineering and Technology");
    expect(values.degree).toBe("BSc Computer Science");
    expect(values.startDate).toBe("2017-09-01");
    expect(values.endDate).toBe("2021-06-30");
    expect(values.id).toBeNull();
  });

  it("carries an id through for an edit", () => {
    const { values } = parseEducationForm(
      form({ ...valid, id: "9f1c0a3e-0000-4000-8000-000000000000" }),
    );
    expect(values.id).toBe("9f1c0a3e-0000-4000-8000-000000000000");
  });

  it("requires an institution", () => {
    const { fieldErrors } = parseEducationForm(form({ institution: "  " }));
    expect(fieldErrors.institution).toBe("Enter the school or university.");
  });

  it("allows an entry with only the institution known", () => {
    const { values, fieldErrors } = parseEducationForm(form({ institution: "NUST" }));
    expect(fieldErrors).toEqual({});
    expect(values.startDate).toBeNull();
    expect(values.endDate).toBeNull();
    expect(values.degree).toBeNull();
    expect(values.grade).toBeNull();
  });

  it("accepts only one of the two dates", () => {
    const startOnly = parseEducationForm(
      form({ institution: "NUST", start_date: "2019-09-01" }),
    );
    expect(startOnly.fieldErrors).toEqual({});
    expect(startOnly.values.endDate).toBeNull();

    const endOnly = parseEducationForm(
      form({ institution: "NUST", end_date: "2019-06-30" }),
    );
    expect(endOnly.fieldErrors).toEqual({});
    expect(endOnly.values.startDate).toBeNull();
  });

  it("rejects an end date before the start date", () => {
    const { fieldErrors } = parseEducationForm(
      form({ institution: "NUST", start_date: "2020-09-01", end_date: "2019-06-30" }),
    );
    expect(fieldErrors.end_date).toBe("The end date must be on or after the start date.");
  });

  it("allows a future end date for an expected graduation", () => {
    const nextYear = new Date().getUTCFullYear() + 1;
    const { fieldErrors } = parseEducationForm(
      form({
        institution: "NUST",
        start_date: "2024-09-01",
        end_date: `${nextYear}-06-30`,
      }),
    );
    expect(fieldErrors).toEqual({});
  });

  it("rejects a future start date and an impossible date", () => {
    const nextYear = new Date().getUTCFullYear() + 1;
    expect(
      parseEducationForm(form({ institution: "NUST", start_date: `${nextYear}-01-01` }))
        .fieldErrors.start_date,
    ).toBe("The start date cannot be in the future.");
    expect(
      parseEducationForm(form({ institution: "NUST", start_date: "2019-02-30" }))
        .fieldErrors.start_date,
    ).toBe("Enter a real date, such as 2019-09-01.");
  });

  it("rejects an over-long institution", () => {
    const { fieldErrors } = parseEducationForm(form({ institution: "x".repeat(161) }));
    expect(fieldErrors.institution).toBe(
      "Keep the institution name under 160 characters.",
    );
  });
});

describe("formatEducationYears", () => {
  it("shows a range when both dates are present", () => {
    expect(formatEducationYears("2017-09-01", "2021-06-30")).toBe("2017 – 2021");
  });

  it("says Since when only the start is known", () => {
    expect(formatEducationYears("2024-09-01", null)).toBe("Since 2024");
  });

  it("says Completed when only the end is known", () => {
    expect(formatEducationYears(null, "2021-06-30")).toBe("Completed 2021");
  });

  it("returns null when neither date is known", () => {
    expect(formatEducationYears(null, null)).toBeNull();
  });
});
