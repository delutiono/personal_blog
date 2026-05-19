import { describe, expect, it } from "vitest";
import { CmsValidationError, savePost } from "../src/lib/cms/mutations";
import type { PostType } from "../src/lib/cms/types";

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
