import type { APIRoute } from "astro";
import { requireAdmin } from "../../../lib/cms/auth";
import { mediaObjectPath } from "../../../lib/cms/storage";
import { createCmsAdminClient } from "../../../lib/cms/supabase";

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
  const file = form.get("file");

  if (!(file instanceof File)) {
    return new Response("Missing file", { status: 400, headers: responseHeaders });
  }

  const supabase = createCmsAdminClient();
  const path = mediaObjectPath("uploads", file.name);
  const { error } = await supabase.storage.from("display").upload(path, file, {
    contentType: file.type,
    upsert: false,
  });

  if (error) {
    return new Response(error.message, { status: 500, headers: responseHeaders });
  }

  const publicUrl = supabase.storage.from("display").getPublicUrl(path).data.publicUrl;
  return Response.json({ bucket: "display", path, publicUrl }, { headers: responseHeaders });
};
