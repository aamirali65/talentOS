import { describe, expect, it } from "vitest";
import { computeCompletion, type CompletionInput } from "./completion";

const empty: CompletionInput = {
  hasName: false,
  hasHeadline: false,
  hasLocation: false,
  summaryLength: 0,
  experienceCount: 0,
  educationCount: 0,
  skillCount: 0,
  projectCount: 0,
  certificationCount: 0,
  hasWorkArrangement: false,
  hasSalaryRange: false,
};

const requiredFilled: CompletionInput = {
  hasName: true,
  hasHeadline: true,
  hasLocation: true,
  summaryLength: 120,
  experienceCount: 2,
  educationCount: 1,
  skillCount: 5,
  projectCount: 0,
  certificationCount: 0,
  hasWorkArrangement: true,
  hasSalaryRange: true,
};

describe("profile completion", () => {
  it("gives nothing for an empty profile and names the highest-value first step", () => {
    const result = computeCompletion(empty);
    expect(result.score).toBe(0);
    expect(result.complete).toBe(false);
    expect(result.nextStep?.key).toBe("experience");
  });

  it("reads only real fields: a blank profile never scores", () => {
    expect(computeCompletion({ ...empty, summaryLength: 0 }).score).toBe(0);
  });

  it("counts the required sections, and they add up to 85", () => {
    const result = computeCompletion(requiredFilled);
    expect(result.requiredPoints).toBe(85);
    expect(result.score).toBe(85);
    expect(result.complete).toBe(true);
    expect(result.nextStep).toBeNull();
  });

  it("lets optional sections take a complete profile from 85 to 100", () => {
    const result = computeCompletion({
      ...requiredFilled,
      projectCount: 1,
      certificationCount: 1,
    });
    expect(result.score).toBe(100);
    expect(result.complete).toBe(true);
  });

  it("never blocks completion on projects or certifications", () => {
    const result = computeCompletion(requiredFilled);
    const projects = result.sections.find((section) => section.key === "projects");
    const certifications = result.sections.find(
      (section) => section.key === "certifications",
    );
    expect(projects?.optional).toBe(true);
    expect(certifications?.optional).toBe(true);
    expect(projects?.done).toBe(false);
    expect(result.complete).toBe(true);
  });

  it("awards partial credit where part of a section is filled", () => {
    expect(computeCompletion({ ...empty, hasName: true }).score).toBe(4);
    expect(
      computeCompletion({ ...empty, hasName: true, hasHeadline: true, hasLocation: true })
        .score,
    ).toBe(10);
    expect(computeCompletion({ ...empty, summaryLength: 20 }).score).toBe(4);
    expect(computeCompletion({ ...empty, summaryLength: 50 }).score).toBe(7);
    expect(computeCompletion({ ...empty, experienceCount: 1 }).score).toBe(15);
    expect(computeCompletion({ ...empty, skillCount: 2 }).score).toBe(8);
    expect(computeCompletion({ ...empty, skillCount: 3 }).score).toBe(15);
    expect(computeCompletion({ ...empty, hasWorkArrangement: true }).score).toBe(5);
  });

  it("sends the candidate to the open section worth the most, ties in onboarding order", () => {
    const result = computeCompletion({
      ...requiredFilled,
      experienceCount: 0,
      educationCount: 0,
    });
    expect(result.nextStep?.key).toBe("experience");
    expect(result.nextStep?.href).toBe("/profile/experience");

    // Experience and skills are both five points short, so the earlier section wins.
    const tie = computeCompletion({
      ...requiredFilled,
      experienceCount: 1,
      skillCount: 3,
    });
    expect(tie.nextStep?.key).toBe("experience");

    // With no experience gap, skills outrank the lighter sections.
    const skills = computeCompletion({ ...requiredFilled, skillCount: 0 });
    expect(skills.nextStep?.key).toBe("skills");
  });

  it("caps the score at 100 even if weights are added later", () => {
    const generous = computeCompletion({
      ...requiredFilled,
      projectCount: 4,
      certificationCount: 4,
    });
    expect(generous.score).toBe(100);
  });

  it("keeps every section reachable from a known page", () => {
    for (const section of computeCompletion(requiredFilled).sections) {
      expect(section.href.startsWith("/profile")).toBe(true);
    }
  });
});
