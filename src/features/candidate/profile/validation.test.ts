import { describe, expect, it } from "vitest";
import { parseProfileForm } from "./validation";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("parseProfileForm", () => {
  it("accepts a complete, sensible profile", () => {
    const { values, fieldErrors } = parseProfileForm(
      form({
        full_name: "Aamir Ali",
        phone: "+92 300 1234567",
        headline: "Backend engineer",
        summary: "Four years building payment systems.",
        location: "Lahore",
        country: "Pakistan",
        years_experience: "4.5",
        preferred_work_arrangement: "remote",
        expected_salary_min: "150000",
        expected_salary_max: "220000",
        salary_currency: "usd",
      }),
    );

    expect(fieldErrors).toEqual({});
    expect(values.yearsExperience).toBe(4.5);
    expect(values.currency).toBe("USD");
    expect(values.workArrangement).toBe("remote");
    expect(values.salaryMax).toBe(220000);
  });

  it("requires a name", () => {
    const { fieldErrors } = parseProfileForm(form({ full_name: "   " }));
    expect(fieldErrors.full_name).toBe("Enter your name.");
  });

  it("turns empty optional fields into null, not empty strings", () => {
    const { values } = parseProfileForm(
      form({ full_name: "Aamir", headline: "", summary: "" }),
    );
    expect(values.headline).toBeNull();
    expect(values.summary).toBeNull();
    expect(values.yearsExperience).toBeNull();
    expect(values.salaryMin).toBeNull();
  });

  it("defaults the currency when it is left blank", () => {
    expect(parseProfileForm(form({ full_name: "Aamir" })).values.currency).toBe("USD");
  });

  it("rejects a salary range that runs backwards", () => {
    const { fieldErrors } = parseProfileForm(
      form({
        full_name: "Aamir",
        expected_salary_min: "200",
        expected_salary_max: "100",
      }),
    );
    expect(fieldErrors.expected_salary_max).toBe(
      "The maximum must be at least the minimum.",
    );
  });

  it("allows a range with only one end set", () => {
    const { fieldErrors } = parseProfileForm(
      form({ full_name: "Aamir", expected_salary_min: "200" }),
    );
    expect(fieldErrors).toEqual({});
  });

  it("rejects a non-numeric salary", () => {
    const { fieldErrors } = parseProfileForm(
      form({ full_name: "Aamir", expected_salary_min: "200k" }),
    );
    expect(fieldErrors.expected_salary_min).toBe(
      "Minimum salary must be a whole number.",
    );
  });

  it("rejects negative-looking experience and implausible values", () => {
    expect(
      parseProfileForm(form({ full_name: "A", years_experience: "-2" })).fieldErrors
        .years_experience,
    ).toBe("Use a number like 3 or 3.5.");
    expect(
      parseProfileForm(form({ full_name: "A", years_experience: "99" })).fieldErrors
        .years_experience,
    ).toBe("That is more than 70 years.");
  });

  it("rejects an unknown work arrangement", () => {
    const { fieldErrors } = parseProfileForm(
      form({ full_name: "A", preferred_work_arrangement: "moon" }),
    );
    expect(fieldErrors.preferred_work_arrangement).toBe(
      "Choose one of the listed arrangements.",
    );
  });

  it("rejects a bad currency code", () => {
    const { fieldErrors } = parseProfileForm(
      form({ full_name: "A", salary_currency: "US" }),
    );
    expect(fieldErrors.salary_currency).toBe("Use a three-letter code, such as USD.");
  });

  it("rejects a phone number with letters", () => {
    const { fieldErrors } = parseProfileForm(form({ full_name: "A", phone: "call me" }));
    expect(fieldErrors.phone).toBe("Use digits, spaces and + ( ) - only.");
  });

  it("rejects an over-long headline", () => {
    const { fieldErrors } = parseProfileForm(
      form({ full_name: "A", headline: "x".repeat(161) }),
    );
    expect(fieldErrors.headline).toBe("Headline must be under 160 characters.");
  });
});
