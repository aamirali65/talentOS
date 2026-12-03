import { describe, expect, it } from "vitest";
import { formatSkillMeta, parseSkillForm } from "./validation";

const SKILL = "11111111-1111-4111-8111-111111111111";
const ROW = "22222222-2222-4222-8222-222222222222";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("parseSkillForm", () => {
  it("requires a catalogue skill when adding", () => {
    const { values, fieldErrors } = parseSkillForm(form({}));
    expect(fieldErrors.skill_id).toBe("Choose a skill.");
    expect(values.skillId).toBeNull();
  });

  it("accepts a new skill with proficiency and years", () => {
    const { values, fieldErrors } = parseSkillForm(
      form({ skill_id: SKILL, proficiency: "4", years_experience: "6.5" }),
    );
    expect(fieldErrors).toEqual({});
    expect(values).toEqual({
      id: null,
      skillId: SKILL,
      proficiency: 4,
      yearsExperience: 6.5,
    });
  });

  it("keeps proficiency and years optional", () => {
    const { values, fieldErrors } = parseSkillForm(form({ skill_id: SKILL }));
    expect(fieldErrors).toEqual({});
    expect(values.proficiency).toBeNull();
    expect(values.yearsExperience).toBeNull();
  });

  it("rejects a proficiency outside 1 to 5", () => {
    expect(
      parseSkillForm(form({ skill_id: SKILL, proficiency: "9" })).fieldErrors.proficiency,
    ).toBeDefined();
    expect(
      parseSkillForm(form({ skill_id: SKILL, proficiency: "0" })).fieldErrors.proficiency,
    ).toBeDefined();
  });

  it("rejects more than one decimal place or an implausible number of years", () => {
    expect(
      parseSkillForm(form({ skill_id: SKILL, years_experience: "2.25" })).fieldErrors
        .years_experience,
    ).toBeDefined();
    expect(
      parseSkillForm(form({ skill_id: SKILL, years_experience: "61" })).fieldErrors
        .years_experience,
    ).toBeDefined();
    expect(
      parseSkillForm(form({ skill_id: SKILL, years_experience: "-1" })).fieldErrors
        .years_experience,
    ).toBeDefined();
  });

  it("does not require a catalogue id when editing an existing row", () => {
    const { values, fieldErrors } = parseSkillForm(
      form({ id: ROW, proficiency: "5", years_experience: "10" }),
    );
    expect(fieldErrors).toEqual({});
    expect(values.id).toBe(ROW);
    expect(values.skillId).toBeNull();
    expect(values.proficiency).toBe(5);
  });

  it("rejects a malformed row id", () => {
    expect(parseSkillForm(form({ id: "not-a-uuid" })).fieldErrors.id).toBeDefined();
  });
});

describe("formatSkillMeta", () => {
  it("joins a level and years", () => {
    expect(formatSkillMeta(4, 3)).toBe("Advanced · 3 years");
  });

  it("says year in the singular", () => {
    expect(formatSkillMeta(3, 1)).toBe("Intermediate · 1 year");
  });

  it("shows whichever part exists", () => {
    expect(formatSkillMeta(5, null)).toBe("Expert");
    expect(formatSkillMeta(null, 2)).toBe("2 years");
  });

  it("returns null when nothing is stated", () => {
    expect(formatSkillMeta(null, null)).toBeNull();
  });
});
