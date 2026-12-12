import { describe, expect, it } from "vitest";
import {
  hasCompletedOnboarding,
  onboardingDestination,
  type OnboardingFacts,
} from "./onboarding-state";

function facts(overrides: Partial<OnboardingFacts>): OnboardingFacts {
  return {
    role: "candidate",
    headline: null,
    location: null,
    jobTitle: null,
    ...overrides,
  };
}

describe("hasCompletedOnboarding", () => {
  it("sends a candidate without a headline or location back to onboarding", () => {
    expect(hasCompletedOnboarding(facts({}))).toBe(false);
  });

  it("sends a candidate whose answers are whitespace only back to onboarding", () => {
    expect(hasCompletedOnboarding(facts({ headline: "   ", location: "  " }))).toBe(
      false,
    );
  });

  it("treats a candidate with a headline as onboarded", () => {
    expect(
      hasCompletedOnboarding(facts({ headline: "Backend engineer, payments" })),
    ).toBe(true);
  });

  it("treats a candidate with a location as onboarded", () => {
    expect(
      hasCompletedOnboarding(facts({ headline: null, location: "Lahore, Pakistan" })),
    ).toBe(true);
  });

  it("sends an employer without a job title back to onboarding", () => {
    expect(hasCompletedOnboarding(facts({ role: "employer", jobTitle: null }))).toBe(
      false,
    );
  });

  it("treats an employer with a job title as onboarded", () => {
    expect(
      hasCompletedOnboarding(facts({ role: "employer", jobTitle: "Talent lead" })),
    ).toBe(true);
  });

  it("treats an admin as always onboarded", () => {
    expect(hasCompletedOnboarding(facts({ role: "admin" }))).toBe(true);
  });
});

describe("onboardingDestination", () => {
  it("routes an incomplete candidate to onboarding after sign-in", () => {
    expect(onboardingDestination(facts({}))).toBe("/onboarding");
  });

  it("routes a candidate who saved a headline to their dashboard", () => {
    expect(onboardingDestination(facts({ headline: "Backend engineer" }))).toBe(
      "/dashboard",
    );
  });

  it("routes a candidate who saved only a location to their dashboard", () => {
    expect(
      onboardingDestination(facts({ headline: null, location: "Lahore, Pakistan" })),
    ).toBe("/dashboard");
  });

  it("routes an incomplete employer to onboarding after sign-in", () => {
    expect(onboardingDestination(facts({ role: "employer", jobTitle: null }))).toBe(
      "/onboarding",
    );
  });

  it("routes a complete employer to the marketing home", () => {
    expect(
      onboardingDestination(facts({ role: "employer", jobTitle: "Talent lead" })),
    ).toBe("/employer/dashboard");
  });

  it("routes an admin straight through to the marketing home", () => {
    expect(onboardingDestination(facts({ role: "admin" }))).toBe("/admin");
  });
});
