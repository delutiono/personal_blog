import fs from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import matter from "gray-matter";
import yaml from "js-yaml";

type GalleryFile = {
  title?: string;
  summary?: string;
  location?: string;
  date?: string;
  tags?: unknown;
  cover?: string | null;
  photos?: Array<{
    title?: string;
    alt?: string;
    original?: string | null;
    display?: string;
    thumbnail?: string;
    capturedAt?: string | null;
    camera?: string | null;
    lens?: string | null;
  }>;
};

export function parseTags(value: unknown): string[] {
  const tags = Array.isArray(value) ? value : String(value ?? "").split(",");
  return Array.from(new Set(tags.map((tag) => String(tag).trim()).filter(Boolean)));
}

function serviceClient() {
  const supabaseUrl = process.env.PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !secretKey) {
    throw new Error("Missing Supabase migration environment variables");
  }

  return createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function migratePosts(supabase: ReturnType<typeof serviceClient>) {
  const contentDirs = [
    ["journal", path.join(process.cwd(), "src/content/journal")],
    ["note", path.join(process.cwd(), "src/content/notes")],
  ] as const;

  for (const [type, dir] of contentDirs) {
    const files = await fs.readdir(dir);

    for (const file of files.filter((name) => /\.(md|mdx)$/i.test(name))) {
      const parsed = matter(await fs.readFile(path.join(dir, file), "utf8"));
      const slug = file.replace(/\.(md|mdx)$/i, "");
      const publishedAt = parsed.data.date ? `${parsed.data.date}T00:00:00.000Z` : null;
      const { error } = await supabase.from("posts").upsert(
        {
          type,
          title: parsed.data.title,
          slug,
          summary: parsed.data.summary ?? parsed.data.topic ?? "",
          body_markdown: parsed.content.trim(),
          tags: parseTags(parsed.data.tags),
          cover_image_path: parsed.data.cover ?? null,
          status: "published",
          published_at: publishedAt,
        },
        { onConflict: "type,slug" },
      );

      if (error) {
        throw error;
      }
    }
  }
}

async function migrateGalleries(supabase: ReturnType<typeof serviceClient>) {
  const galleryDir = path.join(process.cwd(), "src/content/galleries");
  const galleryFiles = await fs.readdir(galleryDir);

  for (const file of galleryFiles.filter((name) => /\.(yml|yaml)$/i.test(name))) {
    const data = yaml.load(await fs.readFile(path.join(galleryDir, file), "utf8")) as GalleryFile;
    const slug = file.replace(/\.(yml|yaml)$/i, "");
    const { data: gallery, error } = await supabase
      .from("galleries")
      .upsert(
        {
          title: data.title,
          slug,
          summary: data.summary ?? "",
          location: data.location ?? "",
          date: data.date,
          tags: parseTags(data.tags),
          cover_image_path: data.cover ?? null,
          status: "published",
          published_at: data.date ? `${data.date}T00:00:00.000Z` : null,
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single();

    if (error) {
      throw error;
    }

    for (const [index, photo] of (data.photos ?? []).entries()) {
      const { error: photoError } = await supabase.from("photos").upsert(
        {
          gallery_id: gallery.id,
          title: photo.title,
          caption: "",
          alt: photo.alt ?? "",
          original_path: photo.original ?? null,
          display_path: photo.display,
          thumbnail_path: photo.thumbnail,
          captured_at: photo.capturedAt ?? null,
          camera: photo.camera ?? null,
          lens: photo.lens ?? null,
          sort_order: index,
        },
        { onConflict: "gallery_id,display_path" },
      );

      if (photoError) {
        throw photoError;
      }
    }
  }
}

export async function migrateCmsContent() {
  const supabase = serviceClient();
  await migratePosts(supabase);
  await migrateGalleries(supabase);
}

if (process.argv[1]?.endsWith("cms-migrate.ts")) {
  migrateCmsContent()
    .then(() => {
      console.log("CMS migration complete");
    })
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
