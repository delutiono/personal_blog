import { createClient } from "@supabase/supabase-js";
import { fixtureGalleries, fixturePhotos, fixturePosts } from "../src/lib/cms/fixtures";
import type { CmsGallery, CmsPhoto, CmsPost } from "../src/lib/cms/types";

type CmsSnapshot = {
  posts: Pick<CmsPost, "type" | "slug">[];
  galleries: Pick<CmsGallery, "id" | "slug">[];
  photos: Pick<CmsPhoto, "galleryId" | "displayPath">[];
};

function duplicateKeys(values: string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();

  for (const value of values) {
    if (seen.has(value)) {
      duplicates.add(value);
    }

    seen.add(value);
  }

  return Array.from(duplicates).sort();
}

export function collectCmsCheckFailures(snapshot: CmsSnapshot): string[] {
  const failures: string[] = [];
  const duplicatePostSlugs = duplicateKeys(snapshot.posts.map((post) => `${post.type}:${post.slug}`));
  const duplicateGallerySlugs = duplicateKeys(snapshot.galleries.map((gallery) => gallery.slug));

  for (const slug of duplicatePostSlugs) {
    failures.push(`Duplicate post slug: ${slug}`);
  }

  for (const slug of duplicateGallerySlugs) {
    failures.push(`Duplicate gallery slug: ${slug}`);
  }

  for (const gallery of snapshot.galleries) {
    const photos = snapshot.photos.filter((photo) => photo.galleryId === gallery.id);

    if (photos.length === 0) {
      failures.push(`Gallery has no photos: ${gallery.slug}`);
    }
  }

  for (const photo of snapshot.photos) {
    if (!photo.displayPath.trim()) {
      failures.push(`Photo missing display path in gallery: ${photo.galleryId}`);
    }
  }

  return failures;
}

function localSnapshot(): CmsSnapshot {
  return {
    posts: fixturePosts.map((post) => ({ type: post.type, slug: post.slug })),
    galleries: fixtureGalleries.map((gallery) => ({ id: gallery.id, slug: gallery.slug })),
    photos: fixturePhotos.map((photo) => ({ galleryId: photo.galleryId, displayPath: photo.displayPath })),
  };
}

async function remoteSnapshot(): Promise<CmsSnapshot> {
  const supabaseUrl = process.env.PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !secretKey) {
    return localSnapshot();
  }

  const supabase = createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const [{ data: posts, error: postsError }, { data: galleries, error: galleriesError }, { data: photos, error: photosError }] =
    await Promise.all([
      supabase.from("posts").select("type,slug"),
      supabase.from("galleries").select("id,slug"),
      supabase.from("photos").select("gallery_id,display_path"),
    ]);

  if (postsError) throw postsError;
  if (galleriesError) throw galleriesError;
  if (photosError) throw photosError;

  return {
    posts: (posts ?? []).map((post) => ({ type: post.type as CmsPost["type"], slug: post.slug as string })),
    galleries: (galleries ?? []).map((gallery) => ({ id: gallery.id as string, slug: gallery.slug as string })),
    photos: (photos ?? []).map((photo) => ({
      galleryId: photo.gallery_id as string,
      displayPath: photo.display_path as string,
    })),
  };
}

export async function checkCmsContent(): Promise<string[]> {
  return collectCmsCheckFailures(await remoteSnapshot());
}

if (process.argv[1]?.endsWith("cms-check.ts")) {
  checkCmsContent()
    .then((failures) => {
      if (failures.length > 0) {
        for (const failure of failures) {
          console.error(failure);
        }

        process.exit(1);
      }

      console.log("CMS check passed");
    })
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
