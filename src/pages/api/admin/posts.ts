import type { APIRoute } from "astro";
import { requireAdmin } from "../../../lib/cms/auth";
import { CmsValidationError, savePost } from "../../../lib/cms/mutations";
import { createCmsAdminClient } from "../../../lib/cms/supabase";
import type { PostType } from "../../../lib/cms/types";

function redirectWithHeaders(location: string, headers: Headers) {
  headers.set("Location", location);
  return new Response(null, { status: 303, headers });
}

function isPostType(value: string): value is PostType {
  return value === "journal" || value === "note";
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
  const tags = (form.get("tags")?.toString() ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const type = form.get("type")?.toString() || "journal";

  if (!isPostType(type)) {
    return new Response("Invalid post type", { status: 400, headers: responseHeaders });
  }

  let id: string;

  try {
    id = await savePost(createCmsAdminClient(), {
      id: form.get("id")?.toString() || undefined,
      type,
      title: form.get("title")?.toString() ?? "",
      slug: form.get("slug")?.toString() ?? "",
      summary: form.get("summary")?.toString() ?? "",
      bodyMarkdown: form.get("bodyMarkdown")?.toString() ?? "",
      tags,
      coverImagePath: form.get("coverImagePath")?.toString() || null,
      status: form.get("intent")?.toString() === "publish" ? "published" : "draft",
    });
  } catch (error) {
    if (error instanceof CmsValidationError) {
      return new Response(error.message, { status: 400, headers: responseHeaders });
    }

    throw error;
  }

  return redirectWithHeaders(`/admin/posts/${id}/`, responseHeaders);
};
