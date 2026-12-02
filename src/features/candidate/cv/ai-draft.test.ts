import { describe, expect, it } from "vitest";
import { mergeCvDrafts, normaliseAiCv } from "./ai-draft";
import type { ParsedCv, ParsedEducation, ParsedExperience } from "./parse";

function role(title: string, company: string, startDate: string): ParsedExperience {
  return {
    title,
    company,
    location: null,
    startDate,
    endDate: null,
    isCurrent: false,
  };
}

function qualification(institution: string, degree: string): ParsedEducation {
  return {
    institution,
    degree,
    field: null,
    startDate: null,
    endDate: null,
    grade: null,
  };
}

function draft(overrides: Partial<ParsedCv> = {}): ParsedCv {
  return {
    email: null,
    phone: null,
    headline: null,
    summary: null,
    experience: [],
    education: [],
    skills: [],
    ...overrides,
  };
}

describe("normaliseAiCv", () => {
  it("accepts a complete payload and normalises dates, case and duplicates", () => {
    const result = normaliseAiCv({
      email: "Ayesha@Example.com",
      phone: "+92 300 1234567",
      headline: "Backend engineer",
      summary: "Backend engineer with five years building payment systems.",
      experience: [
        {
          title: "Senior Backend Engineer",
          company: "Northwind Payments",
          location: "Lahore",
          startDate: "2021-3",
          endDate: "2021-05",
          isCurrent: true,
        },
      ],
      education: [
        {
          institution: "University of the Punjab",
          degree: "BSc Computer Science",
          field: "Computer Science",
          startDate: "2015",
          endDate: "",
          grade: "First class",
        },
      ],
      skills: [" TypeScript ", "typescript", "Go"],
    });

    expect(result).toEqual({
      email: "ayesha@example.com",
      phone: "+92 300 1234567",
      headline: "Backend engineer",
      summary: "Backend engineer with five years building payment systems.",
      experience: [
        {
          title: "Senior Backend Engineer",
          company: "Northwind Payments",
          location: "Lahore",
          startDate: "2021-03-01",
          endDate: null,
          isCurrent: true,
        },
      ],
      education: [
        {
          institution: "University of the Punjab",
          degree: "BSc Computer Science",
          field: "Computer Science",
          startDate: null,
          endDate: null,
          grade: "First class",
        },
      ],
      skills: ["TypeScript", "Go"],
    });
  });

  it("returns null when the answer is not an object or carries nothing", () => {
    expect(normaliseAiCv(null)).toBeNull();
    expect(normaliseAiCv("a CV")).toBeNull();
    expect(normaliseAiCv([])).toBeNull();
    expect(normaliseAiCv({})).toBeNull();
    expect(normaliseAiCv({ email: "", experience: [], skills: [] })).toBeNull();
  });

  it("drops a role with no title or no employer", () => {
    const result = normaliseAiCv({
      experience: [
        { title: "", company: "Acme", startDate: "2020-01" },
        { title: "Engineer", company: "", startDate: "2020-01" },
        { title: "Analyst", company: "Beta", startDate: "2018-01" },
      ],
    });

    expect(result?.experience).toHaveLength(1);
    expect(result?.experience[0].title).toBe("Analyst");
  });

  it("drops an end date that runs before the start, and an impossible month", () => {
    const result = normaliseAiCv({
      experience: [
        {
          title: "Engineer",
          company: "Acme",
          startDate: "2020-06",
          endDate: "2019-01",
        },
        {
          title: "Analyst",
          company: "Beta",
          startDate: "2020-13",
          endDate: "2021-01",
        },
      ],
    });

    expect(result?.experience[0].endDate).toBeNull();
    expect(result?.experience[1].startDate).toBeNull();
  });

  it("treats a bad email, a short phone and a one-word summary as absent", () => {
    const result = normaliseAiCv({
      email: "not-an-email",
      phone: "12345",
      summary: "Engineer",
      skills: ["Go"],
    });

    expect(result?.email).toBeNull();
    expect(result?.phone).toBeNull();
    expect(result?.summary).toBeNull();
    expect(result?.skills).toEqual(["Go"]);
  });

  it("clips a long headline at a word boundary", () => {
    const long = `${"Backend engineer ".repeat(20)}`.trim();
    const result = normaliseAiCv({ headline: long, skills: ["Go"] });
    const headline = result?.headline ?? "";

    expect(headline.length).toBeLessThanOrEqual(100);
    // The cut lands between words, never inside one.
    expect(long.startsWith(`${headline} `)).toBe(true);
  });

  it("caps roles and skills rather than trusting the count", () => {
    const roles = Array.from({ length: 25 }, (_, index) => ({
      title: `Role ${index}`,
      company: "Acme",
      startDate: "2020-01",
    }));
    const skills = Array.from({ length: 60 }, (_, index) => `Skill ${index}`);

    const result = normaliseAiCv({ experience: roles, skills });

    expect(result?.experience).toHaveLength(20);
    expect(result?.skills).toHaveLength(50);
  });
});

describe("mergeCvDrafts", () => {
  it("takes the AI headline, summary and contact, and fills the phone from the parser", () => {
    const merged = mergeCvDrafts(
      draft({
        headline: "Backend engineer",
        summary: "Five years of payments.",
        email: "a@b.co",
      }),
      draft({ phone: "+92 300 1234567", email: "other@b.co" }),
    );

    expect(merged.headline).toBe("Backend engineer");
    expect(merged.summary).toBe("Five years of payments.");
    expect(merged.email).toBe("a@b.co");
    expect(merged.phone).toBe("+92 300 1234567");
  });

  it("keeps the model's roles instead of mixing in the parser's duplicates and noise", () => {
    const merged = mergeCvDrafts(
      draft({
        experience: [role("Senior Engineer", "Northwind", "2021-03-01")],
      }),
      draft({
        experience: [
          role("senior engineer", "northwind", "2021-03-01"),
          role(
            "Led the ledger service and the settlement pipeline.",
            "Built the checkout flow used by three markets.",
            "2019-01-01",
          ),
        ],
      }),
    );

    expect(merged.experience).toHaveLength(1);
    expect(merged.experience[0].title).toBe("Senior Engineer");
  });

  it("falls back to the parser's entries for a section the model left empty", () => {
    const fallback = draft({
      experience: [role("Analyst", "Beta", "2018-01-01")],
      education: [qualification("University of the Punjab", "BSc Computer Science")],
    });

    const merged = mergeCvDrafts(draft({ skills: ["Go"] }), fallback);

    expect(merged.experience).toEqual(fallback.experience);
    expect(merged.education).toEqual(fallback.education);
  });

  it("merges skills in the AI's order with no case-only duplicates", () => {
    const merged = mergeCvDrafts(
      draft({ skills: ["TypeScript", "Go"] }),
      draft({ skills: ["typescript", "Docker", "Go"] }),
    );

    expect(merged.skills).toEqual(["TypeScript", "Go", "Docker"]);
  });
});
