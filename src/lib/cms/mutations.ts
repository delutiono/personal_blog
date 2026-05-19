import type { SupabaseClient } from "@supabase/supabase-js";
import type { CmsPost, ContentStatus, PostType } from "./types";
import { assertPublishablePost, assertValidSlug, normalizeSlug } from "./validation";

export class CmsValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CmsValidationError";
  }
}

export type PostInput = {
  id?: string;
  type: PostType;
  title: string;
  slug: string;
  summary: string;
  bodyMarkdown: string;
  tags: string[];
  coverImagePath: string | null;
  status: ContentStatus;
};

function postRow(input: PostInput, publishedAt?: string | null) {
  const status = input.status;
  const now = new Date().toISOString();
  const post: CmsPost = {
    id: input.id ?? "new",
    type: input.type,
    title: input.title.trim(),
    slug: normalizeSlug(input.slug || input.title),
    summary: input.summary.trim(),
    bodyMarkdown: input.bodyMarkdown,
    tags: input.tags,
    coverImagePath: input.coverImagePath,
    status,
    publishedAt: status === "published" ? (publishedAt ?? now) : null,
    createdAt: now,
    updatedAt: now,
  };

  try {
    if (!post.slug) {
      throw new Error("Post slug is required");
    }

    assertValidSlug(post.slug);

    if (status === "published") {
      assertPublishablePost(post);
    }
  } catch (error) {
    throw new CmsValidationError(error instanceof Error ? error.message : "Invalid post input");
  }

  return {
    type: post.type,
    title: post.title,
    slug: post.slug,
    summary: post.summary,
    body_markdown: post.bodyMarkdown,
    tags: post.tags,
    cover_image_path: post.coverImagePath,
    status: post.status,
    published_at: post.publishedAt,
  };
}

async function getExistingPostPublishedAt(supabase: SupabaseClient, id: string): Promise<string | null> {
  const { data, error } = await supabase.from("posts").select("published_at").eq("id", id).maybeSingle();

  if (error) {
    throw error;
  }

  return (data as { published_at: string | null } | null)?.published_at ?? null;
}

export async function savePost(supabase: SupabaseClient, input: PostInput): Promise<string> {
  if (input.id) {
    const publishedAt =
      input.status === "published" ? await getExistingPostPublishedAt(supabase, input.id) : null;
    const { data, error } = await supabase
      .from("posts")
      .update(postRow(input, publishedAt))
      .eq("id", input.id)
      .select("id")
      .single();

    if (error) {
      throw error;
    }

    return data.id;
  }

  const { data, error } = await supabase.from("posts").insert(postRow(input)).select("id").single();

  if (error) {
    throw error;
  }

  return data.id;
}
