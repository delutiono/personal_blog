import type { SupabaseClient } from "@supabase/supabase-js";
import type { CmsGallery, CmsGalleryWithPhotos, CmsPhoto, CmsPost, PostType } from "./types";

export type CmsRepository = {
  listPublishedPosts(type?: PostType): Promise<CmsPost[]>;
  getPublishedPostBySlug(type: PostType, slug: string): Promise<CmsPost | null>;
  listPublishedGalleries(): Promise<CmsGallery[]>;
  getPublishedGalleryBySlug(slug: string): Promise<CmsGalleryWithPhotos | null>;
};

type PostRow = {
  id: string;
  type: PostType;
  title: string;
  slug: string;
  summary: string;
  body_markdown?: string;
  tags: string[] | null;
  cover_image_path: string | null;
  status: CmsPost["status"];
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

type GalleryRow = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  location: string;
  date: string;
  tags: string[] | null;
  cover_photo_id: string | null;
  cover_image_path: string | null;
  status: CmsGallery["status"];
  sort_order: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

type PublishedPhotoRow = {
  id: string;
  gallery_id: string;
  title: string;
  caption: string;
  alt: string;
  display_path: string;
  thumbnail_path: string;
  captured_at: string | null;
  camera: string | null;
  lens: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

const postListSelect =
  "id,type,title,slug,summary,tags,cover_image_path,status,published_at,created_at,updated_at";
const postDetailSelect = `${postListSelect},body_markdown`;
const gallerySelect =
  "id,title,slug,summary,location,date,tags,cover_photo_id,cover_image_path,status,sort_order,published_at,created_at,updated_at";
const publishedPhotoSelect =
  "id,gallery_id,title,caption,alt,display_path,thumbnail_path,captured_at,camera,lens,sort_order,created_at,updated_at";

function mapPost(row: PostRow): CmsPost {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    slug: row.slug,
    summary: row.summary,
    bodyMarkdown: row.body_markdown ?? "",
    tags: row.tags ?? [],
    coverImagePath: row.cover_image_path,
    status: row.status,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapGallery(row: GalleryRow): CmsGallery {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    summary: row.summary,
    location: row.location,
    date: row.date,
    tags: row.tags ?? [],
    coverPhotoId: row.cover_photo_id,
    coverImagePath: row.cover_image_path,
    status: row.status,
    sortOrder: row.sort_order,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapPublishedPhoto(row: PublishedPhotoRow): CmsPhoto {
  return {
    id: row.id,
    galleryId: row.gallery_id,
    title: row.title,
    caption: row.caption,
    alt: row.alt,
    originalPath: null,
    displayPath: row.display_path,
    thumbnailPath: row.thumbnail_path,
    capturedAt: row.captured_at,
    camera: row.camera,
    lens: row.lens,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function throwIfError(error: unknown): void {
  if (error) {
    throw error;
  }
}

export function createSupabaseCmsRepository(supabase: SupabaseClient): CmsRepository {
  return {
    async listPublishedPosts(type) {
      let query = supabase.from("posts").select(postListSelect).eq("status", "published").order("published_at", {
        ascending: false,
      });

      if (type) {
        query = query.eq("type", type);
      }

      const { data, error } = await query;
      throwIfError(error);

      return ((data ?? []) as PostRow[]).map(mapPost);
    },

    async getPublishedPostBySlug(type, slug) {
      const { data, error } = await supabase
        .from("posts")
        .select(postDetailSelect)
        .eq("status", "published")
        .eq("type", type)
        .eq("slug", slug)
        .maybeSingle();
      throwIfError(error);

      return data ? mapPost(data as PostRow) : null;
    },

    async listPublishedGalleries() {
      const { data, error } = await supabase
        .from("galleries")
        .select(gallerySelect)
        .eq("status", "published")
        .order("date", { ascending: false });
      throwIfError(error);

      return ((data ?? []) as GalleryRow[]).map(mapGallery);
    },

    async getPublishedGalleryBySlug(slug) {
      const { data: galleryData, error: galleryError } = await supabase
        .from("galleries")
        .select(gallerySelect)
        .eq("status", "published")
        .eq("slug", slug)
        .maybeSingle();
      throwIfError(galleryError);

      if (!galleryData) {
        return null;
      }

      const gallery = mapGallery(galleryData as GalleryRow);
      const { data: photosData, error: photosError } = await supabase
        .from("published_photos")
        .select(publishedPhotoSelect)
        .eq("gallery_id", gallery.id)
        .order("sort_order", { ascending: true });
      throwIfError(photosError);

      return {
        gallery,
        photos: ((photosData ?? []) as PublishedPhotoRow[]).map(mapPublishedPhoto),
      };
    },
  };
}
