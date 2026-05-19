import type { APIRoute } from "astro";
import { requireAdmin } from "../../../lib/cms/auth";
import { parseIndexedInteger } from "../../../lib/cms/forms";
import { CmsValidationError, saveGallery, savePhotoRows } from "../../../lib/cms/mutations";
import { createCmsAdminClient } from "../../../lib/cms/supabase";
import type { CmsPhoto } from "../../../lib/cms/types";

function redirectWithHeaders(location: string, headers: Headers) {
  headers.set("Location", location);
  return new Response(null, { status: 303, headers });
}

function strings(form: FormData, name: string): string[] {
  return form.getAll(name).map((value) => value.toString());
}

function parsePhotoInputs(form: FormData, galleryId: string): CmsPhoto[] {
  const ids = strings(form, "photoId[]");
  const titles = strings(form, "photoTitle[]");
  const captions = strings(form, "photoCaption[]");
  const alts = strings(form, "photoAlt[]");
  const displayPaths = strings(form, "photoDisplayPath[]");
  const thumbnailPaths = strings(form, "photoThumbnailPath[]");
  const originalPaths = strings(form, "photoOriginalPath[]");
  const sortOrders = strings(form, "photoSortOrder[]");

  return displayPaths
    .map((displayPath, index) => ({
      id: ids[index] || `new-${index}`,
      galleryId,
      title: titles[index] ?? "",
      caption: captions[index] ?? "",
      alt: alts[index] ?? "",
      originalPath: originalPaths[index] || null,
      displayPath,
      thumbnailPath: thumbnailPaths[index] ?? "",
      capturedAt: null,
      camera: null,
      lens: null,
      sortOrder: parseIndexedInteger(sortOrders[index], index),
      createdAt: "",
      updatedAt: "",
    }))
    .filter((photo) => photo.title || photo.displayPath || photo.thumbnailPath);
}

export const POST: APIRoute = async ({ request, cookies }) => {
  const responseHeaders = new Headers();

  try {
    await requireAdmin(request, cookies, responseHeaders);
  } catch (error) {
    if (error instanceof Response && error.status === 403) {
      return new Response("Forbidden", { status: 403, headers: responseHeaders });
    }

    throw error;
  }

  const form = await request.formData();
  const id = form.get("id")?.toString() || undefined;
  const photoInputs = parsePhotoInputs(form, id ?? "new");
  const tags = (form.get("tags")?.toString() ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const supabase = createCmsAdminClient();
  const desiredStatus = form.get("intent")?.toString() === "publish" ? "published" : "draft";
  const galleryInput = {
    id,
    title: form.get("title")?.toString() ?? "",
    slug: form.get("slug")?.toString() ?? "",
    summary: form.get("summary")?.toString() ?? "",
    location: form.get("location")?.toString() ?? "",
    date: form.get("date")?.toString() ?? "",
    tags,
    coverImagePath: form.get("coverImagePath")?.toString() || null,
    status: desiredStatus,
    photos: photoInputs,
  } as const;

  try {
    let galleryId = id;

    if (!galleryId) {
      galleryId = await saveGallery(supabase, { ...galleryInput, status: "draft", photos: [] });
    }

    const targetGalleryId = galleryId;
    const scopedPhotos = photoInputs.map((photo) => ({
        id: photo.id.startsWith("new-") ? undefined : photo.id,
        galleryId: targetGalleryId,
        title: photo.title,
        caption: photo.caption,
        alt: photo.alt,
        originalPath: photo.originalPath,
        displayPath: photo.displayPath,
        thumbnailPath: photo.thumbnailPath,
        sortOrder: photo.sortOrder,
      }));

    if (desiredStatus === "published") {
      await savePhotoRows(supabase, scopedPhotos);
      galleryId = await saveGallery(supabase, { ...galleryInput, id: galleryId, status: "published" });
    } else {
      galleryId = await saveGallery(supabase, { ...galleryInput, id: galleryId, status: "draft" });
      await savePhotoRows(supabase, scopedPhotos);
    }

    return redirectWithHeaders(`/admin/galleries/${galleryId}/`, responseHeaders);
  } catch (error) {
    if (error instanceof CmsValidationError) {
      return new Response(error.message, { status: 400, headers: responseHeaders });
    }

    throw error;
  }
};
