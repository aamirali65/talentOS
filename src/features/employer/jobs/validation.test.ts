import { describe, expect, it } from "vitest";
import { parseJobForm } from "./validation";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const VALID = {
  title: "  Backend engineer  ",
  description: "Build and maintain the hiring API.",
  location: "Remote",
  work_arrangement: "remote",
  employment_type: "full_time",
  experience_level: "Mid-level",
  min_experience_years: "3.5",
  salary_min: "90000",
  salary_max: "120000",
  salary_currency: "usd",
};

describe("parseJobForm", () => {
  it("accepts a plausible job and normalises its fields", () => {
    const { values, fieldErrors } = parseJobForm(form(VALID));
    expect(fieldErrors).toEqual({});
    expect(values).toEqual({
      title: "Backend engineer",
      description: "Build and maintain the hiring API.",
      location: "Remote",
      workArrangement: "remote",
      employmentType: "full_time",
      experienceLevel: "Mid-level",
      minExperienceYears: 3.5,
      salaryMin: 90000,
      salaryMax: 120000,
      currency: "USD",
    });
  });

  it("requires a title and a description", () => {
    const { fieldErrors } = parseJobForm(form({ title: " ", description: "" }));
    expect(fieldErrors.title).toBe("Enter a job title.");
    expect(fieldErrors.description).toBe("Describe the role.");
  });

  it("defaults blank selects to the database defaults", () => {
    const { values, fieldErrors } = parseJobForm(
      form({
        title: "Role",
        description: "What the role does",
        work_arrangement: "",
        employment_type: "",
      }),
    );
    expect(fieldErrors).toEqual({});
    expect(values.workArrangement).toBe("onsite");
    expect(values.employmentType).toBe("full_time");
    expect(values.currency).toBe("USD");
  });

  it("refuses unknown arrangements and employment types", () => {
    const { fieldErrors } = parseJobForm(
      form({
        title: "Role",
        description: "Details",
        work_arrangement: "underwater",
        employment_type: "sometimes",
      }),
    );
    expect(fieldErrors.work_arrangement).toBe("Choose one of the listed arrangements.");
    expect(fieldErrors.employment_type).toBe(
      "Choose one of the listed employment types.",
    );
  });

  it("keeps the salary range ordered", () => {
    const { fieldErrors } = parseJobForm(
      form({ ...VALID, salary_min: "120000", salary_max: "90000" }),
    );
    expect(fieldErrors.salary_max).toBe("The maximum must be at least the minimum.");
  });

  it("refuses unusable years and salary figures", () => {
    const { fieldErrors } = parseJobForm(
      form({ ...VALID, min_experience_years: "three", salary_min: "lots" }),
    );
    expect(fieldErrors.min_experience_years).toBe(
      "Use a number like 3 or 3.5, up to 70.",
    );
    expect(fieldErrors.salary_min).toBe("Minimum salary must be a whole number.");
  });

  it("never accepts status from the form", () => {
    const { values } = parseJobForm(form({ ...VALID, status: "published" }));
    expect(values).not.toHaveProperty("status");
  });
});
