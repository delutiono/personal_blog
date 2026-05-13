import { describe, expect, it } from "vitest";
import { withBase } from "../src/lib/urls";

describe("URL helpers", () => {
  it("keeps root-relative paths unchanged when the base is root", () => {
    expect(withBase("/galleries/shanghai-night/", "/")).toBe("/galleries/shanghai-night/");
  });

  it("prefixes internal paths with the deployment base", () => {
    expect(withBase("/media/processed/photo.webp", "/photo-blog/")).toBe(
      "/photo-blog/media/processed/photo.webp"
    );
    expect(withBase("journal/first-photo-walk/", "/photo-blog/")).toBe(
      "/photo-blog/journal/first-photo-walk/"
    );
  });

  it("leaves absolute external URLs unchanged", () => {
    expect(withBase("https://example.com/photo.webp", "/photo-blog/")).toBe(
      "https://example.com/photo.webp"
    );
  });
});
