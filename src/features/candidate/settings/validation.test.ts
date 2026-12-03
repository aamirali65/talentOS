import { describe, expect, it } from "vitest";
import { parseAccountForm, parsePasswordChange } from "./validation";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("parseAccountForm", () => {
  it("trims a valid name", () => {
    const { values, fieldErrors } = parseAccountForm(form({ full_name: "  Aamir Ali " }));
    expect(fieldErrors).toEqual({});
    expect(values.fullName).toBe("Aamir Ali");
  });

  it("requires a name", () => {
    expect(
      parseAccountForm(form({ full_name: "   " })).fieldErrors.full_name,
    ).toBeDefined();
  });

  it("caps the name at the shared limit", () => {
    const long = "a".repeat(121);
    expect(
      parseAccountForm(form({ full_name: long })).fieldErrors.full_name,
    ).toBeDefined();
  });
});

describe("parsePasswordChange", () => {
  const valid = {
    current_password: "old-password",
    new_password: "new-password-1",
    confirm_password: "new-password-1",
  };

  it("accepts a matching, strong new password", () => {
    const { values, fieldErrors } = parsePasswordChange(form(valid));
    expect(fieldErrors).toEqual({});
    expect(values).toEqual({
      currentPassword: "old-password",
      newPassword: "new-password-1",
    });
  });

  it("requires the current password", () => {
    expect(
      parsePasswordChange(form({ ...valid, current_password: "" })).fieldErrors
        .current_password,
    ).toBeDefined();
  });

  it("applies the shared password rule to the new password", () => {
    expect(
      parsePasswordChange(
        form({ ...valid, new_password: "short", confirm_password: "short" }),
      ).fieldErrors.new_password,
    ).toBeDefined();
  });

  it("refuses to reuse the current password", () => {
    expect(
      parsePasswordChange(
        form({
          current_password: "same-password",
          new_password: "same-password",
          confirm_password: "same-password",
        }),
      ).fieldErrors.new_password,
    ).toBeDefined();
  });

  it("requires the confirmation to match", () => {
    expect(
      parsePasswordChange(form({ ...valid, confirm_password: "different" })).fieldErrors
        .confirm_password,
    ).toBeDefined();
  });
});
