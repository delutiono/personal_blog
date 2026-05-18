import { describe, expect, it } from "vitest";
import { formatCmsDate, getCmsYear } from "../src/lib/cms/display";

describe("CMS display helpers", () => {
  it("formats nullable CMS timestamps for display", () => {
    expect(formatCmsDate("2026-05-17T00:00:00.000Z")).toBe("2026-05-17");
    expect(formatCmsDate(null)).toBe("未发布");
    expect(formatCmsDate(undefined)).toBe("未发布");
  });

  it("returns a year for archive grouping", () => {
    expect(getCmsYear("2026-05-17T00:00:00.000Z")).toBe("2026");
    expect(getCmsYear(null)).toBe("未发布");
    expect(getCmsYear(undefined)).toBe("未发布");
  });
});
