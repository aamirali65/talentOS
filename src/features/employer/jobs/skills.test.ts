import { describe, expect, it } from "vitest";
import { parseSkillsForm, skillFieldName } from "./skills";

const IDS = [
  "11111111-1111-4111-8111-111111111111",
  "22222222-2222-4222-8222-222222222222",
  "33333333-3333-4333-8333-333333333333",
];

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("parseSkillsForm", () => {
  it("splits required from preferred and omits the rest", () => {
    const result = parseSkillsForm(
      form({
        [skillFieldName(IDS[0])]: "required",
        [skillFieldName(IDS[1])]: "preferred",
        [skillFieldName(IDS[2])]: "none",
      }),
      IDS,
    );
    expect(result).toEqual({ required: [IDS[0]], preferred: [IDS[1]] });
  });

  it("treats a missing control as not included", () => {
    expect(parseSkillsForm(form({}), IDS)).toEqual({ required: [], preferred: [] });
  });

  it("ignores unknown ids and values", () => {
    const result = parseSkillsForm(
      form({
        [skillFieldName(IDS[0])]: "verified",
        [skillFieldName("44444444-4444-4444-8444-444444444444")]: "required",
      }),
      IDS,
    );
    expect(result).toEqual({ required: [], preferred: [] });
  });
});
