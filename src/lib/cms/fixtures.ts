import type { CmsGallery, CmsGalleryWithPhotos, CmsPhoto, CmsPost, PostType } from "./types";
import type { CmsRepository } from "./repository";

const now = "2026-05-18T00:00:00.000Z";

export const fixturePosts: CmsPost[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    type: "journal",
    title: "First Photo Walk",
    slug: "first-photo-walk",
    summary: "A first public journal entry.",
    bodyMarkdown: "Published notes from a photo walk.",
    tags: ["photo", "walk"],
    coverImagePath: "/images/first-photo-walk.jpg",
    status: "published",
    publishedAt: "2026-05-17T00:00:00.000Z",
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    type: "journal",
    title: "Draft Note",
    slug: "draft-note",
    summary: "A draft journal entry.",
    bodyMarkdown: "Draft content.",
    tags: [],
    coverImagePath: null,
    status: "draft",
    publishedAt: null,
    createdAt: now,
    updatedAt: now,
  },
];

export const fixtureGalleries: CmsGallery[] = [
  {
    id: "33333333-3333-4333-8333-333333333333",
    title: "Shanghai Night",
    slug: "shanghai-night",
    summary: "Night views along the Bund.",
    location: "Shanghai",
    date: "2026-05-16",
    tags: ["night", "city"],
    coverPhotoId: "44444444-4444-4444-8444-444444444444",
    coverImagePath: "/display/shanghai-night/bund.jpg",
    status: "published",
    sortOrder: 0,
    publishedAt: "2026-05-17T00:00:00.000Z",
    createdAt: now,
    updatedAt: now,
  },
];

export const fixturePhotos: CmsPhoto[] = [
  {
    id: "55555555-5555-4555-8555-555555555555",
    galleryId: "33333333-3333-4333-8333-333333333333",
    title: "浦东灯影",
    caption: "Lights reflected along the Pudong skyline.",
    alt: "Pudong skyline lights over the river",
    originalPath: "/originals/shanghai-night/pudong.raw",
    displayPath: "/display/shanghai-night/pudong.jpg",
    thumbnailPath: "/display/shanghai-night/pudong-thumb.jpg",
    capturedAt: "2026-05-16",
    camera: "Fujifilm X100V",
    lens: "23mm",
    sortOrder: 1,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "44444444-4444-4444-8444-444444444444",
    galleryId: "33333333-3333-4333-8333-333333333333",
    title: "外滩远望",
    caption: "Looking across the river at night.",
    alt: "Shanghai skyline viewed from the Bund",
    originalPath: "/originals/shanghai-night/bund.raw",
    displayPath: "/display/shanghai-night/bund.jpg",
    thumbnailPath: "/display/shanghai-night/bund-thumb.jpg",
    capturedAt: "2026-05-16",
    camera: "Fujifilm X100V",
    lens: "23mm",
    sortOrder: 0,
    createdAt: now,
    updatedAt: now,
  },
];

function byPublishedAtDescending<T extends { publishedAt: string | null }>(left: T, right: T): number {
  return (right.publishedAt ?? "").localeCompare(left.publishedAt ?? "");
}

export function createFixtureCmsRepository(): CmsRepository {
  return {
    async listPublishedPosts(type?: PostType) {
      return fixturePosts
        .filter((post) => post.status === "published")
        .filter((post) => (type ? post.type === type : true))
        .toSorted(byPublishedAtDescending)
        .map((post) => ({ ...post, bodyMarkdown: "" }));
    },

    async getPublishedPostBySlug(type: PostType, slug: string) {
      return fixturePosts.find((post) => post.status === "published" && post.type === type && post.slug === slug) ?? null;
    },

    async listPublishedGalleries() {
      return fixtureGalleries.filter((gallery) => gallery.status === "published").toSorted((left, right) => {
        return right.date.localeCompare(left.date);
      });
    },

    async getPublishedGalleryBySlug(slug: string): Promise<CmsGalleryWithPhotos | null> {
      const gallery = fixtureGalleries.find((item) => item.status === "published" && item.slug === slug);

      if (!gallery) {
        return null;
      }

      return {
        gallery,
        photos: fixturePhotos
          .filter((photo) => photo.galleryId === gallery.id)
          .toSorted((left, right) => left.sortOrder - right.sortOrder)
          .map((photo) => ({ ...photo, originalPath: null })),
      };
    },
  };
}
