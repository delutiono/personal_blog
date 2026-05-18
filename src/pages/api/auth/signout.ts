import type { APIRoute } from "astro";
import { createCmsServerClient } from "../../../lib/cms/supabase";

function redirectWithHeaders(location: string, headers: Headers) {
  headers.set("Location", location);
  return new Response(null, { status: 303, headers });
}

export const POST: APIRoute = async ({ request, cookies }) => {
  const responseHeaders = new Headers();
  const supabase = createCmsServerClient(request, cookies, responseHeaders);
  const { error } = await supabase.auth.signOut();

  if (error) {
    return new Response("退出失败", { status: 500, headers: responseHeaders });
  }

  return redirectWithHeaders("/admin/login/", responseHeaders);
};
