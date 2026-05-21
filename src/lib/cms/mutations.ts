import type { SupabaseClient } from "@supabase/supabase-js";
import type { CmsGallery, CmsPhoto, CmsPost, ContentStatus, PostType } from "./types";
import { assertPublishableGallery, assertPublishablePost, assertValidSlug, normalizeSlug } from "./validation";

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

export type GalleryInput = {
  id?: string;
  title: string;
  slug: string;
  summary: string;
  location: string;
  date: string;
  tags: string[];
  coverImagePath: string | null;
  status: ContentStatus;
  photos: CmsPhoto[];
};

export type PhotoInput = {
  id?: string;
  galleryId: string;
  title: string;
  caption: string;
  alt: string;
  originalPath: string | null;
  displayPath: string;
  thumbnailPath: string;
  sortOrder: number;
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

function galleryRow(input: GalleryInput, publishedAt?: string | null) {
  const status = input.status;
  const now = new Date().toISOString();
  const gallery: CmsGallery = {
    id: input.id ?? "new",
    title: input.title.trim(),
    slug: normalizeSlug(input.slug || input.title),
    summary: input.summary.trim(),
    location: input.location.trim(),
    date: input.date,
    tags: input.tags,
    coverPhotoId: null,
    coverImagePath: input.coverImagePath,
    status,
    sortOrder: 0,
    publishedAt: status === "published" ? (publishedAt ?? now) : null,
    createdAt: now,
    updatedAt: now,
  };

  try {
    if (!gallery.slug) {
      throw new Error("Gallery slug is required");
    }

    assertValidSlug(gallery.slug);

    if (status === "published") {
      assertPublishableGallery({ gallery, photos: input.photos });
    }
  } catch (error) {
    throw new CmsValidationError(error instanceof Error ? error.message : "Invalid gallery input");
  }

  return {
    title: gallery.title,
    slug: gallery.slug,
    summary: gallery.summary,
    location: gallery.location,
    date: gallery.date,
    tags: gallery.tags,
    cover_image_path: gallery.coverImagePath,
    status: gallery.status,
    published_at: gallery.publishedAt,
  };
}

async function getExistingGalleryPublishedAt(supabase: SupabaseClient, id: string): Promise<string | null> {
  const { data, error } = await supabase.from("galleries").select("published_at").eq("id", id).maybeSingle();

  if (error) {
    throw error;
  }

  return (data as { published_at: string | null } | null)?.published_at ?? null;
}

function photoRow(input: PhotoInput) {
  const title = input.title.trim();
  const displayPath = input.displayPath.trim();
  const thumbnailPath = input.thumbnailPath.trim();

  if (!title || !displayPath || !thumbnailPath) {
    throw new CmsValidationError("Photo title, display path, and thumbnail path are required");
  }

  return {
    gallery_id: input.galleryId,
    title,
    caption: input.caption.trim(),
    alt: input.alt.trim(),
    original_path: input.originalPath,
    display_path: displayPath,
    thumbnail_path: thumbnailPath,
    sort_order: input.sortOrder,
  };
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

export async function saveGallery(supabase: SupabaseClient, input: GalleryInput): Promise<string> {
  if (input.id) {
    const publishedAt =
      input.status === "published" ? await getExistingGalleryPublishedAt(supabase, input.id) : null;
    const { data, error } = await supabase
      .from("galleries")
      .update(galleryRow(input, publishedAt))
      .eq("id", input.id)
      .select("id")
      .single();

    if (error) {
      throw error;
    }

    return data.id;
  }

  const { data, error } = await supabase.from("galleries").insert(galleryRow(input)).select("id").single();

  if (error) {
    throw error;
  }

  return data.id;
}

export async function savePhotoRows(supabase: SupabaseClient, inputs: PhotoInput[]): Promise<void> {
  for (const input of inputs) {
    if (input.id) {
      const { error } = await supabase
        .from("photos")
        .update(photoRow(input))
        .eq("id", input.id)
        .eq("gallery_id", input.galleryId)
        .select("id")
        .single();

      if (error) {
        throw error;
      }
    } else {
      const { error } = await supabase.from("photos").insert(photoRow(input)).select("id").single();

      if (error) {
        throw error;
      }
    }
  }
}
