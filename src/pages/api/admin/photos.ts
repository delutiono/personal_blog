import type { APIRoute } from "astro";
import { requireAdmin } from "../../../lib/cms/auth";
import { parseIndexedInteger } from "../../../lib/cms/forms";
import { CmsValidationError, savePhotoRows } from "../../../lib/cms/mutations";
import { createCmsAdminClient } from "../../../lib/cms/supabase";

function redirectWithHeaders(location: string, headers: Headers) {
  headers.set("Location", location);
  return new Response(null, { status: 303, headers });
}

function strings(form: FormData, name: string): string[] {
  return form.getAll(name).map((value) => value.toString());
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
  const galleryId = form.get("galleryId")?.toString() ?? "";

  if (!galleryId) {
    return new Response("Missing gallery id", { status: 400, headers: responseHeaders });
  }

  const ids = strings(form, "photoId[]");
  const titles = strings(form, "photoTitle[]");
  const captions = strings(form, "photoCaption[]");
  const alts = strings(form, "photoAlt[]");
  const displayPaths = strings(form, "photoDisplayPath[]");
  const thumbnailPaths = strings(form, "photoThumbnailPath[]");
  const originalPaths = strings(form, "photoOriginalPath[]");
  const sortOrders = strings(form, "photoSortOrder[]");

  try {
    await savePhotoRows(
      createCmsAdminClient(),
      displayPaths
        .map((displayPath, index) => ({
          id: ids[index] || undefined,
          galleryId,
          title: titles[index] ?? "",
          caption: captions[index] ?? "",
          alt: alts[index] ?? "",
          originalPath: originalPaths[index] || null,
          displayPath,
          thumbnailPath: thumbnailPaths[index] ?? "",
          sortOrder: parseIndexedInteger(sortOrders[index], index),
        }))
        .filter((photo) => photo.title || photo.displayPath || photo.thumbnailPath),
    );
  } catch (error) {
    if (error instanceof CmsValidationError) {
      return new Response(error.message, { status: 400, headers: responseHeaders });
    }

    throw error;
  }

  return redirectWithHeaders(`/admin/galleries/${galleryId}/`, responseHeaders);
};
