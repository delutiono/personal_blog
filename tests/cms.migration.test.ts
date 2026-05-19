import { describe, expect, it } from "vitest";
import { parseTags } from "../scripts/cms-migrate";

describe("CMS migration helpers", () => {
  it("normalizes comma tags", () => {
    expect(parseTags("城市, 夜景,城市")).toEqual(["城市", "夜景"]);
  });

  it("normalizes array tags", () => {
    expect(parseTags(["photo", " photo ", "", "night"])).toEqual(["photo", "night"]);
  });
});
