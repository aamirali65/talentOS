import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthorizationResult } from "@/lib/auth/roles";

/**
 * The layout is an async Server Component, so its authorization behaviour is
 * tested by calling it directly with the collaborators mocked. This is the
 * deterministic proof that a candidate session cannot reach an employer page;
 * the live signed-in check is an e2e test and needs real credentials.
 */
const m = vi.hoisted(() => {
  const redirect = vi.fn((path: string): never => {
    throw new Error(`redirect:${path}`);
  });
  const connection = vi.fn(async () => {});
  const requireRoleForCurrentUser =
    vi.fn<(roles: readonly string[]) => Promise<AuthorizationResult>>();
  const getSessionProfile = vi.fn(async () => null);
  const AppShell = vi.fn((props: { children: unknown }) => props.children);
  return { redirect, connection, requireRoleForCurrentUser, getSessionProfile, AppShell };
});

vi.mock("next/navigation", () => ({ redirect: m.redirect }));
vi.mock("next/server", () => ({ connection: m.connection }));
vi.mock("@/lib/auth/roles", () => ({
  requireRoleForCurrentUser: m.requireRoleForCurrentUser,
}));
vi.mock("@/lib/auth/session-profile", () => ({ getSessionProfile: m.getSessionProfile }));
vi.mock("@/components/shared/app-shell", () => ({ AppShell: m.AppShell }));

import EmployerLayout from "./layout";

const employer: AuthorizationResult = {
  allowed: true,
  userId: "11111111-1111-4111-8111-111111111111",
  role: "employer",
};

function refusal(
  reason: "unauthenticated" | "forbidden" | "suspended" | "unavailable",
): AuthorizationResult {
  return { allowed: false, reason };
}

beforeEach(() => {
  vi.clearAllMocks();
  m.getSessionProfile.mockResolvedValue(null);
});

describe("employer layout role guard", () => {
  it("checks the employer role at request time before rendering", async () => {
    m.requireRoleForCurrentUser.mockResolvedValue(employer);
    const element = await EmployerLayout({ children: "content" });

    expect(m.connection).toHaveBeenCalledOnce();
    expect(m.connection.mock.invocationCallOrder[0]).toBeLessThan(
      m.requireRoleForCurrentUser.mock.invocationCallOrder[0],
    );
    expect(m.requireRoleForCurrentUser.mock.invocationCallOrder[0]).toBeLessThan(
      m.getSessionProfile.mock.invocationCallOrder[0],
    );
    expect(m.requireRoleForCurrentUser).toHaveBeenCalledWith(["employer"]);
    // JSX creates an element; React calls the component later, so assert the
    // element's type and props rather than an AppShell invocation.
    expect(element.type).toBe(m.AppShell);
    expect(element.props.children).toBe("content");
  });

  it("sends a signed-out visitor to sign in", async () => {
    m.requireRoleForCurrentUser.mockResolvedValue(refusal("unauthenticated"));
    await expect(EmployerLayout({ children: "content" })).rejects.toThrow(
      "redirect:/login",
    );
    expect(m.getSessionProfile).not.toHaveBeenCalled();
  });

  it("refuses a signed-in candidate without rendering the shell", async () => {
    m.requireRoleForCurrentUser.mockResolvedValue(refusal("forbidden"));
    await expect(EmployerLayout({ children: "content" })).rejects.toThrow("redirect:/");
    expect(m.getSessionProfile).not.toHaveBeenCalled();
  });

  it("sends a suspended account to onboarding", async () => {
    m.requireRoleForCurrentUser.mockResolvedValue(refusal("suspended"));
    await expect(EmployerLayout({ children: "content" })).rejects.toThrow(
      "redirect:/onboarding",
    );
    expect(m.getSessionProfile).not.toHaveBeenCalled();
  });

  it("surfaces a failed account read as an error, not a logout", async () => {
    m.requireRoleForCurrentUser.mockResolvedValue(refusal("unavailable"));
    await expect(EmployerLayout({ children: "content" })).rejects.toThrow(
      "Could not load your account.",
    );
    expect(m.redirect).not.toHaveBeenCalled();
    expect(m.getSessionProfile).not.toHaveBeenCalled();
  });
});
