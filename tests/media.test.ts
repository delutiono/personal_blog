import { describe, expect, it } from "vitest";
import { getDownloadUrl, getProcessedUrl, isOriginalPath } from "../src/lib/media";

describe("media helpers", () => {
  it("keeps processed public URLs unchanged", () => {
    expect(getProcessedUrl("/media/processed/a.webp")).toBe("/media/processed/a.webp");
  });

  it("maps local original paths to public download URLs", () => {
    expect(getDownloadUrl("media/originals/set/a.jpg")).toBe("/media/originals/set/a.jpg");
  });

  it("recognizes original media paths", () => {
    expect(isOriginalPath("media/originals/set/a.raw")).toBe(true);
    expect(isOriginalPath("/media/processed/set/a.webp")).toBe(false);
  });

  it("normalizes Windows paths", () => {
    expect(getDownloadUrl("media\\originals\\set\\a.jpg")).toBe("/media/originals/set/a.jpg");
  });

  it("can prefix media URLs for subpath deployments", async () => {
    const { withBase } = await import("../src/lib/urls");

    expect(withBase("/media/originals/set/a.jpg", "/photo-blog/")).toBe(
      "/photo-blog/media/originals/set/a.jpg"
    );
  });
});
