import { describe, expect, it } from "vitest";
import { parseIndexedInteger } from "../src/lib/cms/forms";

describe("CMS form helpers", () => {
  it("preserves explicit zero values", () => {
    expect(parseIndexedInteger("0", 3)).toBe(0);
  });

  it("falls back for missing or invalid integer values", () => {
    expect(parseIndexedInteger(undefined, 3)).toBe(3);
    expect(parseIndexedInteger("not-a-number", 3)).toBe(3);
  });
});
