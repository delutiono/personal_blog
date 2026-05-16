import { describe, expect, it } from "vitest";
import { isAdminEmail } from "../src/lib/cms/auth";

describe("CMS auth helpers", () => {
  it("matches administrator email case-insensitively", () => {
    expect(isAdminEmail("Owner@Example.com", "owner@example.com")).toBe(true);
  });

  it("rejects empty or different emails", () => {
    expect(isAdminEmail("", "owner@example.com")).toBe(false);
    expect(isAdminEmail("editor@example.com", "owner@example.com")).toBe(false);
  });
});
