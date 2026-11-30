import { describe, expect, it } from "vitest";
import { isIsoDate } from "@/lib/dates";
import { formatDateRange, parseExperienceForm } from "./validation";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const valid = {
  company_name: "Fintech Ltd",
  job_title: "Backend engineer",
  employment_type: "full_time",
  location: "Lahore",
  start_date: "2021-03-01",
  end_date: "2023-08-31",
  description: "Built the payments ledger.",
};

describe("parseExperienceForm", () => {
  it("accepts a complete entry", () => {
    const { values, fieldErrors } = parseExperienceForm(form(valid));

    expect(fieldErrors).toEqual({});
    expect(values.companyName).toBe("Fintech Ltd");
    expect(values.jobTitle).toBe("Backend engineer");
    expect(values.employmentType).toBe("full_time");
    expect(values.startDate).toBe("2021-03-01");
    expect(values.endDate).toBe("2023-08-31");
    expect(values.isCurrent).toBe(false);
    expect(values.id).toBeNull();
  });

  it("carries an id through for an edit", () => {
    const { values } = parseExperienceForm(
      form({ ...valid, id: "9f1c0a3e-0000-4000-8000-000000000000" }),
    );
    expect(values.id).toBe("9f1c0a3e-0000-4000-8000-000000000000");
  });

  it("requires a company and a title", () => {
    const { fieldErrors } = parseExperienceForm(form({ start_date: "2021-03-01" }));
    expect(fieldErrors.company_name).toBe("Enter the company name.");
    expect(fieldErrors.job_title).toBe("Enter your job title.");
  });

  it("turns empty optional fields into null", () => {
    const { values } = parseExperienceForm(
      form({
        company_name: "A",
        job_title: "B",
        start_date: "2021-03-01",
        is_current: "on",
      }),
    );
    expect(values.location).toBeNull();
    expect(values.description).toBeNull();
    expect(values.endDate).toBeNull();
    expect(values.employmentType).toBeNull();
  });

  it("requires an end date unless the role is current", () => {
    const { fieldErrors } = parseExperienceForm(
      form({ company_name: "A", job_title: "B", start_date: "2021-03-01" }),
    );
    expect(fieldErrors.end_date).toBe(
      "Enter an end date, or mark this as your current role.",
    );
  });

  it("drops the end date when the role is current", () => {
    const { values, fieldErrors } = parseExperienceForm(
      form({ ...valid, is_current: "on", end_date: "2023-08-31" }),
    );
    expect(fieldErrors).toEqual({});
    expect(values.isCurrent).toBe(true);
    expect(values.endDate).toBeNull();
  });

  it("rejects an end date before the start date", () => {
    const { fieldErrors } = parseExperienceForm(
      form({ ...valid, start_date: "2022-01-01", end_date: "2021-12-31" }),
    );
    expect(fieldErrors.end_date).toBe("The end date must be on or after the start date.");
  });

  it("allows a role that ends the day it starts", () => {
    const { fieldErrors } = parseExperienceForm(
      form({ ...valid, start_date: "2022-01-01", end_date: "2022-01-01" }),
    );
    expect(fieldErrors).toEqual({});
  });

  it("rejects impossible calendar dates", () => {
    expect(isIsoDate("2021-02-29")).toBe(false);
    expect(isIsoDate("2020-02-29")).toBe(true);
    expect(isIsoDate("2021-13-01")).toBe(false);
    expect(isIsoDate("01/03/2021")).toBe(false);

    expect(
      parseExperienceForm(form({ ...valid, start_date: "2021-02-29" })).fieldErrors
        .start_date,
    ).toBe("Enter a real date, such as 2021-03-01.");
  });

  it("requires a start date", () => {
    const { fieldErrors } = parseExperienceForm(
      form({ company_name: "A", job_title: "B" }),
    );
    expect(fieldErrors.start_date).toBe("Enter a start date.");
  });

  it("rejects a future start date", () => {
    const nextYear = new Date().getUTCFullYear() + 1;
    const { fieldErrors } = parseExperienceForm(
      form({ ...valid, start_date: `${nextYear}-01-01` }),
    );
    expect(fieldErrors.start_date).toBe("The start date cannot be in the future.");
  });

  it("rejects an unknown employment type", () => {
    const { fieldErrors } = parseExperienceForm(
      form({ ...valid, employment_type: "freelance" }),
    );
    expect(fieldErrors.employment_type).toBe("Choose one of the listed types.");
  });

  it("rejects an over-long title", () => {
    const { fieldErrors } = parseExperienceForm(
      form({ ...valid, job_title: "x".repeat(161) }),
    );
    expect(fieldErrors.job_title).toBe("Keep the job title under 160 characters.");
  });
});

describe("formatDateRange", () => {
  it("uses Present for a current role", () => {
    expect(formatDateRange("2021-03-01", null, true)).toBe("Mar 2021 – Present");
  });

  it("uses the real end month for a past role", () => {
    expect(formatDateRange("2021-03-01", "2023-08-31", false)).toBe(
      "Mar 2021 – Aug 2023",
    );
  });

  it("does not shift the month with a timezone", () => {
    expect(formatDateRange("2021-01-01", "2021-12-01", false)).toBe(
      "Jan 2021 – Dec 2021",
    );
  });

  it("does not call an unmarked, open-ended role current", () => {
    expect(formatDateRange("2021-03-01", null, false)).toBe("Mar 2021 – No end date");
  });
});
