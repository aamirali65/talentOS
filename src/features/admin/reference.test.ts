import { describe, expect, it } from "vitest";
import {
  isReferenceKind,
  isUuid,
  parseReferenceForm,
  slugify,
  usageLabel,
} from "./reference";

describe("slugify", () => {
  it("turns a name into a stable slug", () => {
    expect(slugify("Software Engineering")).toBe("software-engineering");
    expect(slugify("  Data   &  Analytics  ")).toBe("data-analytics");
  });

  it("strips accents rather than dropping the letter", () => {
    expect(slugify("Café")).toBe("cafe");
    expect(slugify("Ingénierie")).toBe("ingenierie");
  });

  it("collapses punctuation and never leaves a leading or trailing hyphen", () => {
    expect(slugify("C++ / Rust!")).toBe("c-rust");
    expect(slugify("---hello---")).toBe("hello");
  });

  it("returns an empty string when there is nothing to keep", () => {
    expect(slugify("日本語")).toBe("");
    expect(slugify("!!!")).toBe("");
  });
});

describe("isReferenceKind", () => {
  it("accepts the three kinds only", () => {
    expect(isReferenceKind("industry")).toBe(true);
    expect(isReferenceKind("job_category")).toBe(true);
    expect(isReferenceKind("skill")).toBe(true);
    expect(isReferenceKind("role")).toBe(false);
    expect(isReferenceKind(null)).toBe(false);
  });
});

describe("isUuid", () => {
  it("accepts a real uuid and refuses anything else", () => {
    expect(isUuid("12345678-90ab-4def-8234-567890abcdef")).toBe(true);
    expect(isUuid("12345678")).toBe(false);
    expect(isUuid("")).toBe(false);
  });
});

describe("parseReferenceForm", () => {
  it("derives the slug from the name when none is supplied", () => {
    expect(parseReferenceForm("industry", { name: "Software" })).toEqual({
      ok: true,
      value: { name: "Software", slug: "software", category: null },
    });
  });

  it("uses a supplied slug so a non-Latin name still has a key", () => {
    expect(
      parseReferenceForm("job_category", { name: "تطوير", slug: "development" }),
    ).toEqual({
      ok: true,
      value: { name: "تطوير", slug: "development", category: null },
    });
  });

  it("refuses a non-Latin name with no slug instead of storing an empty key", () => {
    const result = parseReferenceForm("industry", { name: "تطوير" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.field).toBe("slug");
  });

  it("requires a name and caps its length", () => {
    expect(parseReferenceForm("skill", { name: "   " }).ok).toBe(false);
    expect(parseReferenceForm("skill", { name: "x".repeat(81) }).ok).toBe(false);
  });

  it("keeps a skill's category optional and trimmed", () => {
    expect(
      parseReferenceForm("skill", { name: "React", category: "  Frontend  " }),
    ).toEqual({
      ok: true,
      value: { name: "React", slug: null, category: "Frontend" },
    });
    expect(parseReferenceForm("skill", { name: "React", category: "" })).toEqual({
      ok: true,
      value: { name: "React", slug: null, category: null },
    });
  });

  it("caps a skill category at 60 characters", () => {
    const result = parseReferenceForm("skill", {
      name: "React",
      category: "x".repeat(61),
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.field).toBe("category");
  });
});

describe("usageLabel", () => {
  it("uses the right singular and plural nouns", () => {
    expect(usageLabel("industry", 1)).toBe("Used by 1 company");
    expect(usageLabel("industry", 3)).toBe("Used by 3 companies");
    expect(usageLabel("job_category", 1)).toBe("Used by 1 job");
    expect(usageLabel("job_category", 2)).toBe("Used by 2 jobs");
    expect(usageLabel("skill", 1)).toBe("Used by 1 profile or job entry");
    expect(usageLabel("skill", 4)).toBe("Used by 4 profile or job entries");
  });
});
