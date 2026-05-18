import { describe, expect, it } from "vitest";
import { createFixtureCmsRepository } from "../src/lib/cms/fixtures";

describe("CMS repository", () => {
  it("returns only published posts for public lists", async () => {
    const repo = createFixtureCmsRepository();
    const posts = await repo.listPublishedPosts("journal");
    expect(posts.map((post) => post.slug)).toEqual(["first-photo-walk"]);
  });

  it("omits post bodies from public lists", async () => {
    const repo = createFixtureCmsRepository();
    const posts = await repo.listPublishedPosts("journal");
    expect(posts.map((post) => post.bodyMarkdown)).toEqual([""]);
  });

  it("returns post bodies for public detail lookups", async () => {
    const repo = createFixtureCmsRepository();
    const post = await repo.getPublishedPostBySlug("journal", "first-photo-walk");
    expect(post?.bodyMarkdown).toBe("Published notes from a photo walk.");
  });

  it("returns gallery photos sorted by sort order", async () => {
    const repo = createFixtureCmsRepository();
    const gallery = await repo.getPublishedGalleryBySlug("shanghai-night");
    expect(gallery?.photos.map((photo) => photo.title)).toEqual(["外滩远望", "浦东灯影"]);
  });

  it("hides original paths for public gallery photos", async () => {
    const repo = createFixtureCmsRepository();
    const gallery = await repo.getPublishedGalleryBySlug("shanghai-night");
    expect(gallery?.photos.map((photo) => photo.originalPath)).toEqual([null, null]);
  });

  it("returns null for draft public lookups", async () => {
    const repo = createFixtureCmsRepository();
    await expect(repo.getPublishedPostBySlug("journal", "draft-note")).resolves.toBeNull();
  });
});
