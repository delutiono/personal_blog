import { describe, expect, it } from "vitest";
import { assertPublishableGallery, assertPublishablePost, normalizeSlug } from "../src/lib/cms/validation";

describe("CMS validation", () => {
  it("normalizes slugs into lowercase dash-separated values", () => {
    expect(normalizeSlug(" Shanghai Night 2026 ")).toBe("shanghai-night-2026");
  });

  it("rejects publishing a post without markdown body", () => {
    expect(() =>
      assertPublishablePost({
        id: "post-1",
        type: "journal",
        title: "Post",
        slug: "post",
        summary: "Summary",
        bodyMarkdown: "",
        tags: [],
        coverImagePath: null,
        status: "draft",
        publishedAt: null,
        createdAt: "2026-05-15T00:00:00.000Z",
        updatedAt: "2026-05-15T00:00:00.000Z"
      })
    ).toThrow("Published posts require markdown body");
  });

  it("rejects publishing a gallery without photos", () => {
    expect(() =>
      assertPublishableGallery({
        gallery: {
          id: "gallery-1",
          title: "Gallery",
          slug: "gallery",
          summary: "Summary",
          location: "Shanghai",
          date: "2026-05-12",
          tags: [],
          coverPhotoId: null,
          coverImagePath: null,
          status: "draft",
          sortOrder: 0,
          publishedAt: null,
          createdAt: "2026-05-15T00:00:00.000Z",
          updatedAt: "2026-05-15T00:00:00.000Z"
        },
        photos: []
      })
    ).toThrow("Published galleries require at least one photo");
  });
});
