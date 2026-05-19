import type { SupabaseClient } from "@supabase/supabase-js";
import type { CmsPost, ContentStatus, PostType } from "./types";
import { assertPublishablePost, normalizeSlug } from "./validation";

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

function postRow(input: PostInput) {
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
    publishedAt: status === "published" ? now : null,
    createdAt: now,
    updatedAt: now,
  };

  if (status === "published") {
    assertPublishablePost(post);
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

export async function savePost(supabase: SupabaseClient, input: PostInput): Promise<string> {
  if (input.id) {
    const { data, error } = await supabase.from("posts").update(postRow(input)).eq("id", input.id).select("id").single();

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
