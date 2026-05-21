import type { CmsGalleryWithPhotos, CmsPost } from "./types";

const validSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function normalizeSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function assertValidSlug(slug: string): void {
  if (!validSlugPattern.test(slug)) {
    throw new Error("Slug must use lowercase letters, numbers, and single dashes");
  }
}

export function assertPublishablePost(post: CmsPost): void {
  if (!post.title.trim()) {
    throw new Error("Published posts require title");
  }

  assertValidSlug(post.slug);

  if (!post.bodyMarkdown.trim()) {
    throw new Error("Published posts require markdown body");
  }
}

export function assertPublishableGallery(input: CmsGalleryWithPhotos): void {
  if (!input.gallery.title.trim()) {
    throw new Error("Published galleries require title");
  }

  assertValidSlug(input.gallery.slug);

  if (input.photos.length === 0) {
    throw new Error("Published galleries require at least one photo");
  }

  for (const photo of input.photos) {
    if (!photo.displayPath.trim()) {
      throw new Error("Published gallery photos require display path");
    }

    if (!photo.thumbnailPath.trim()) {
      throw new Error("Published gallery photos require thumbnail path");
    }
  }
}
