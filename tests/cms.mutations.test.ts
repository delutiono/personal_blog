import { describe, expect, it } from "vitest";
import { CmsValidationError, saveGallery, savePhotoRows, savePost } from "../src/lib/cms/mutations";
import type { CmsPhoto, PostType } from "../src/lib/cms/types";

type SavedRow = {
  type: PostType;
  title: string;
  slug: string;
  summary: string;
  body_markdown: string;
  tags: string[];
  cover_image_path: string | null;
  status: "draft" | "published";
  published_at: string | null;
};

function createPostsClient(resultId = "post-1") {
  const calls: {
    insert?: SavedRow;
    selectExisting?: [string, string];
    update?: SavedRow;
    eq?: [string, string];
  } = {};

  const response = {
    select(_columns: string) {
      return {
        single: async () => ({ data: { id: resultId }, error: null }),
      };
    },
  };

  return {
    calls,
    client: {
      from(table: string) {
        expect(table).toBe("posts");
        return {
          insert(row: SavedRow) {
            calls.insert = row;
            return response;
          },
          select(_columns: string) {
            return {
              eq(column: string, value: string) {
                calls.selectExisting = [column, value];
                return {
                  maybeSingle: async () => ({
                    data: { published_at: "2026-05-01T00:00:00.000Z" },
                    error: null,
                  }),
                };
              },
            };
          },
          update(row: SavedRow) {
            calls.update = row;
            return {
              eq(column: string, value: string) {
                calls.eq = [column, value];
                return response;
              },
            };
          },
        };
      },
    },
  };
}

const baseInput = {
  type: "journal" as const,
  title: " Shanghai Night ",
  slug: "",
  summary: " Summary ",
  bodyMarkdown: "Body",
  tags: ["city"],
  coverImagePath: null,
};

describe("CMS post mutations", () => {
  it("inserts posts with normalized fallback slug and trimmed fields", async () => {
    const { client, calls } = createPostsClient("created-post");

    const id = await savePost(client as never, {
      ...baseInput,
      status: "draft",
    });

    expect(id).toBe("created-post");
    expect(calls.insert).toMatchObject({
      title: "Shanghai Night",
      slug: "shanghai-night",
      summary: "Summary",
      status: "draft",
      published_at: null,
    });
  });

  it("validates publishable fields before publishing", async () => {
    const { client } = createPostsClient();

    await expect(
      savePost(client as never, {
        ...baseInput,
        slug: "Valid Slug",
        bodyMarkdown: "",
        status: "published",
      }),
    ).rejects.toThrow(CmsValidationError);
  });

  it("updates existing posts by id instead of inserting", async () => {
    const { client, calls } = createPostsClient("updated-post");

    const id = await savePost(client as never, {
      ...baseInput,
      id: "existing-post",
      slug: "Custom Slug",
      status: "draft",
    });

    expect(id).toBe("updated-post");
    expect(calls.update?.slug).toBe("custom-slug");
    expect(calls.insert).toBeUndefined();
    expect(calls.eq).toEqual(["id", "existing-post"]);
  });

  it("preserves published timestamp when updating an already-published post", async () => {
    const { client, calls } = createPostsClient("updated-post");

    await savePost(client as never, {
      ...baseInput,
      id: "existing-post",
      status: "published",
    });

    expect(calls.selectExisting).toEqual(["id", "existing-post"]);
    expect(calls.update?.published_at).toBe("2026-05-01T00:00:00.000Z");
  });

  it("rethrows persistence failures without converting them to validation errors", async () => {
    const databaseError = new Error("database down");
    const client = {
      from() {
        return {
          insert(_row: SavedRow) {
            return {
              select(_columns: string) {
                return {
                  single: async () => ({ data: null, error: databaseError }),
                };
              },
            };
          },
        };
      },
    };

    await expect(
      savePost(client as never, {
        ...baseInput,
        status: "draft",
      }),
    ).rejects.toBe(databaseError);
  });
});

type SavedGalleryRow = {
  title: string;
  slug: string;
  summary: string;
  location: string;
  date: string;
  tags: string[];
  cover_image_path: string | null;
  status: "draft" | "published";
  published_at: string | null;
};

function createGalleriesClient(resultId = "gallery-1") {
  const calls: {
    insert?: SavedGalleryRow;
    selectExisting?: [string, string];
    update?: SavedGalleryRow;
    eq?: [string, string];
  } = {};

  const response = {
    select(_columns: string) {
      return {
        single: async () => ({ data: { id: resultId }, error: null }),
      };
    },
  };

  return {
    calls,
    client: {
      from(table: string) {
        expect(table).toBe("galleries");
        return {
          insert(row: SavedGalleryRow) {
            calls.insert = row;
            return response;
          },
          select(_columns: string) {
            return {
              eq(column: string, value: string) {
                calls.selectExisting = [column, value];
                return {
                  maybeSingle: async () => ({
                    data: { published_at: "2026-05-02T00:00:00.000Z" },
                    error: null,
                  }),
                };
              },
            };
          },
          update(row: SavedGalleryRow) {
            calls.update = row;
            return {
              eq(column: string, value: string) {
                calls.eq = [column, value];
                return response;
              },
            };
          },
        };
      },
    },
  };
}

const galleryPhoto: CmsPhoto = {
  id: "photo-1",
  galleryId: "gallery-1",
  title: "Photo",
  caption: "",
  alt: "Photo alt",
  originalPath: null,
  displayPath: "display/photo.jpg",
  thumbnailPath: "display/photo-thumb.jpg",
  capturedAt: null,
  camera: null,
  lens: null,
  sortOrder: 0,
  createdAt: "2026-05-19T00:00:00.000Z",
  updatedAt: "2026-05-19T00:00:00.000Z",
};

const baseGalleryInput = {
  title: " Shanghai Night ",
  slug: "",
  summary: " Summary ",
  location: " Shanghai ",
  date: "2026-05-19",
  tags: ["city"],
  coverImagePath: null,
  photos: [galleryPhoto],
};

describe("CMS gallery mutations", () => {
  it("inserts galleries with normalized fallback slug and trimmed fields", async () => {
    const { client, calls } = createGalleriesClient("created-gallery");

    const id = await saveGallery(client as never, {
      ...baseGalleryInput,
      status: "draft",
    });

    expect(id).toBe("created-gallery");
    expect(calls.insert).toMatchObject({
      title: "Shanghai Night",
      slug: "shanghai-night",
      summary: "Summary",
      location: "Shanghai",
      status: "draft",
      published_at: null,
    });
  });

  it("rejects publishing galleries without photos", async () => {
    const { client } = createGalleriesClient();

    await expect(
      saveGallery(client as never, {
        ...baseGalleryInput,
        photos: [],
        status: "published",
      }),
    ).rejects.toThrow(CmsValidationError);
  });

  it("preserves published timestamp when updating an already-published gallery", async () => {
    const { client, calls } = createGalleriesClient("updated-gallery");

    await saveGallery(client as never, {
      ...baseGalleryInput,
      id: "existing-gallery",
      status: "published",
    });

    expect(calls.selectExisting).toEqual(["id", "existing-gallery"]);
    expect(calls.update?.published_at).toBe("2026-05-02T00:00:00.000Z");
  });
});

describe("CMS photo mutations", () => {
  it("scopes existing photo updates to the owning gallery", async () => {
    const calls: string[][] = [];
    const client = {
      from(table: string) {
        expect(table).toBe("photos");
        return {
          update(_row: unknown) {
            return {
              eq(column: string, value: string) {
                calls.push([column, value]);
                return this;
              },
              select(_columns: string) {
                return {
                  single: async () => ({ data: { id: "photo-1" }, error: null }),
                };
              },
            };
          },
        };
      },
    };

    await savePhotoRows(client as never, [
      {
        id: "photo-1",
        galleryId: "gallery-1",
        title: "Photo",
        caption: "",
        alt: "",
        originalPath: null,
        displayPath: "display/photo.jpg",
        thumbnailPath: "display/photo-thumb.jpg",
        sortOrder: 0,
      },
    ]);

    expect(calls).toEqual([
      ["id", "photo-1"],
      ["gallery_id", "gallery-1"],
    ]);
  });
});
