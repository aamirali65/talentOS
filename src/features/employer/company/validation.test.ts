import { describe, expect, it } from "vitest";
import { parseCompanyForm } from "./validation";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("parseCompanyForm", () => {
  it("accepts a plausible company profile", () => {
    const { values, fieldErrors } = parseCompanyForm(
      form({
        name: "  Northwind Labs  ",
        description: "We build tools for hiring teams.",
        website: "https://northwind.example.com",
        size: "11-50",
        location: "Lahore, Pakistan",
      }),
    );
    expect(fieldErrors).toEqual({});
    expect(values).toEqual({
      name: "Northwind Labs",
      description: "We build tools for hiring teams.",
      website: "https://northwind.example.com",
      size: "11-50",
      location: "Lahore, Pakistan",
    });
  });

  it("requires a name and refuses a blank one", () => {
    const { fieldErrors } = parseCompanyForm(form({ name: "   " }));
    expect(fieldErrors.name).toBe("Enter your company name.");
  });

  it("keeps an empty optional field as null, not an empty string", () => {
    const { values, fieldErrors } = parseCompanyForm(
      form({ name: "Acme", description: " ", website: "", size: "", location: "" }),
    );
    expect(fieldErrors).toEqual({});
    expect(values.description).toBeNull();
    expect(values.website).toBeNull();
    expect(values.size).toBeNull();
    expect(values.location).toBeNull();
  });

  it("requires a full http or https address", () => {
    expect(
      parseCompanyForm(form({ name: "Acme", website: "acme.example.com" })).fieldErrors
        .website,
    ).toBe("Use a full address starting with http or https.");
    expect(
      parseCompanyForm(form({ name: "Acme", website: "javascript:alert(1)" })).fieldErrors
        .website,
    ).toBe("Use a full address starting with http or https.");
    expect(
      parseCompanyForm(form({ name: "Acme", website: "http://acme.example.com" }))
        .fieldErrors.website,
    ).toBeUndefined();
  });

  it("enforces length limits on every field", () => {
    const { fieldErrors } = parseCompanyForm(
      form({
        name: "x".repeat(121),
        description: "d".repeat(2001),
        website: `https://example.com/${"w".repeat(290)}`,
        size: "s".repeat(41),
        location: "l".repeat(121),
      }),
    );
    expect(Object.keys(fieldErrors).sort()).toEqual([
      "description",
      "location",
      "name",
      "size",
      "website",
    ]);
  });

  it("never accepts verification_status from the form", () => {
    const { values } = parseCompanyForm(
      form({ name: "Acme", verification_status: "verified" }),
    );
    expect(values).not.toHaveProperty("verification_status");
  });
});
