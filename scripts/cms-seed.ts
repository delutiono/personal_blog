import { createClient } from "@supabase/supabase-js";
import { fixtureGalleries, fixturePhotos, fixturePosts } from "../src/lib/cms/fixtures";

function serviceClient() {
  const supabaseUrl = process.env.PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !secretKey) {
    throw new Error("Missing Supabase seed environment variables");
  }

  return createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function seedCmsContent() {
  const supabase = serviceClient();

  for (const post of fixturePosts) {
    const { error } = await supabase.from("posts").upsert(
      {
        id: post.id,
        type: post.type,
        title: post.title,
        slug: post.slug,
        summary: post.summary,
        body_markdown: post.bodyMarkdown,
        tags: post.tags,
        cover_image_path: post.coverImagePath,
        status: post.status,
        published_at: post.publishedAt,
        created_at: post.createdAt,
        updated_at: post.updatedAt,
      },
      { onConflict: "id" },
    );

    if (error) {
      throw error;
    }
  }

  for (const gallery of fixtureGalleries) {
    const { error } = await supabase.from("galleries").upsert(
      {
        id: gallery.id,
        title: gallery.title,
        slug: gallery.slug,
        summary: gallery.summary,
        location: gallery.location,
        date: gallery.date,
        tags: gallery.tags,
        cover_photo_id: null,
        cover_image_path: gallery.coverImagePath,
        status: gallery.status,
        sort_order: gallery.sortOrder,
        published_at: gallery.publishedAt,
        created_at: gallery.createdAt,
        updated_at: gallery.updatedAt,
      },
      { onConflict: "id" },
    );

    if (error) {
      throw error;
    }
  }

  for (const photo of fixturePhotos) {
    const { error } = await supabase.from("photos").upsert(
      {
        id: photo.id,
        gallery_id: photo.galleryId,
        title: photo.title,
        caption: photo.caption,
        alt: photo.alt,
        original_path: photo.originalPath,
        display_path: photo.displayPath,
        thumbnail_path: photo.thumbnailPath,
        captured_at: photo.capturedAt,
        camera: photo.camera,
        lens: photo.lens,
        sort_order: photo.sortOrder,
        created_at: photo.createdAt,
        updated_at: photo.updatedAt,
      },
      { onConflict: "id" },
    );

    if (error) {
      throw error;
    }
  }

  for (const gallery of fixtureGalleries) {
    const { error } = await supabase
      .from("galleries")
      .update({ cover_photo_id: gallery.coverPhotoId })
      .eq("id", gallery.id);

    if (error) {
      throw error;
    }
  }
}

if (process.argv[1]?.endsWith("cms-seed.ts")) {
  seedCmsContent()
    .then(() => {
      console.log("CMS seed complete");
    })
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
