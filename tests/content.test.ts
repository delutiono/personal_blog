import { describe, expect, it } from "vitest";
import { gallerySchema, journalSchema, noteSchema } from "../src/lib/schemas";

describe("content schemas", () => {
  it("accepts the MVP gallery shape", () => {
    const parsed = gallerySchema.parse({
      title: "Shanghai Night",
      summary: "A short night walk along the river.",
      date: "2026-05-12",
      location: "Shanghai",
      tags: ["city", "night"],
      cover: "/media/processed/shanghai-night/bund-view-display.webp",
      photos: [
        {
          id: "bund-view",
          title: "Bund View",
          original: "media/originals/shanghai-night/bund-view.jpg",
          display: "/media/processed/shanghai-night/bund-view-display.webp",
          thumbnail: "/media/processed/shanghai-night/bund-view-thumb.webp",
          capturedAt: "2026-05-12",
          alt: "Night skyline by the river"
        }
      ]
    });

    expect(parsed.photos[0].id).toBe("bund-view");
  });

  it("requires journal titles", () => {
    expect(() => journalSchema.parse({ date: "2026-05-12", tags: [] })).toThrow();
  });

  it("requires note topics", () => {
    expect(() => noteSchema.parse({ title: "Workflow", date: "2026-05-12", tags: [] })).toThrow();
  });
});

