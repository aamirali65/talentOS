import { describe, expect, it } from "vitest";
import {
  groupCatalogue,
  groupEntries,
  normaliseSkillRows,
  type CandidateSkillRow,
  type SkillEntry,
} from "./rows";

const REACT = { id: "react-id", name: "React", category: "Engineering" };
const SQL = { id: "sql-id", name: "SQL", category: "Data" };
const FIGMA = { id: "figma-id", name: "Figma", category: "Design" };

function row(overrides: Partial<CandidateSkillRow> = {}): CandidateSkillRow {
  return {
    id: "row-1",
    skill_id: "react-id",
    proficiency: 4,
    years_experience: "3.5",
    skill: REACT,
    ...overrides,
  };
}

describe("normaliseSkillRows", () => {
  it("attaches the catalogue skill and normalises a numeric string", () => {
    expect(normaliseSkillRows([row()])).toEqual([
      {
        id: "row-1",
        skillId: "react-id",
        name: "React",
        category: "Engineering",
        proficiency: 4,
        yearsExperience: 3.5,
      },
    ]);
  });

  it("accepts an array embed", () => {
    expect(normaliseSkillRows([row({ skill: [SQL] })])[0]?.name).toBe("SQL");
  });

  it("drops a row whose skill is missing rather than inventing a name", () => {
    expect(normaliseSkillRows([row({ skill: null })])).toEqual([]);
    expect(normaliseSkillRows([row({ skill: [] })])).toEqual([]);
  });

  it("keeps a missing proficiency and years as null", () => {
    const entry = normaliseSkillRows([
      row({ proficiency: null, years_experience: null }),
    ])[0];
    expect(entry?.proficiency).toBeNull();
    expect(entry?.yearsExperience).toBeNull();
  });
});

describe("groupCatalogue", () => {
  it("groups by category and sorts categories and names", () => {
    const groups = groupCatalogue([REACT, SQL, FIGMA]);
    expect(groups.map((group) => group.category)).toEqual([
      "Data",
      "Design",
      "Engineering",
    ]);
    expect(groups[2]?.skills.map((skill) => skill.name)).toEqual(["React"]);
  });

  it("puts an uncategorised skill under Other", () => {
    const groups = groupCatalogue([{ id: "x", name: "Writing", category: null }]);
    expect(groups[0]?.category).toBe("Other");
  });
});

describe("groupEntries", () => {
  it("groups saved entries and keeps each row id", () => {
    const entries: SkillEntry[] = [
      {
        id: "row-1",
        skillId: "react-id",
        name: "React",
        category: "Engineering",
        proficiency: 4,
        yearsExperience: 3,
      },
      {
        id: "row-2",
        skillId: "sql-id",
        name: "SQL",
        category: "Data",
        proficiency: null,
        yearsExperience: null,
      },
    ];
    const groups = groupEntries(entries);
    expect(groups.map((group) => group.category)).toEqual(["Data", "Engineering"]);
    expect(groups[1]?.entries[0]?.id).toBe("row-1");
  });
});
