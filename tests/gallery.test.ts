import { describe, expect, it } from "vitest";
import { getGalleryYear, sortGalleriesByDate, uniqueTags } from "../src/lib/gallery";

const galleries = [
  { id: "old", data: { date: "2025-01-01", tags: ["city"] } },
  { id: "new", data: { date: "2026-05-12", tags: ["city", "night"] } }
];

describe("gallery helpers", () => {
  it("sorts galleries newest first", () => {
    expect(sortGalleriesByDate(galleries).map((item) => item.id)).toEqual(["new", "old"]);
  });

  it("extracts gallery year", () => {
    expect(getGalleryYear({ data: { date: "2026-05-12" } })).toBe("2026");
  });

  it("deduplicates tags", () => {
    expect(uniqueTags(galleries)).toEqual(["city", "night"]);
  });
});

