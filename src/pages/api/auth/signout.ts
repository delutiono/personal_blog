import type { APIRoute } from "astro";
import { createCmsServerClient } from "../../../lib/cms/supabase";

function redirectWithHeaders(location: string, headers: Headers) {
  headers.set("Location", location);
  return new Response(null, { status: 303, headers });
}

export const POST: APIRoute = async ({ request, cookies }) => {
  const responseHeaders = new Headers();
  const supabase = createCmsServerClient(request, cookies, responseHeaders);
  await supabase.auth.signOut();

  return redirectWithHeaders("/admin/login/", responseHeaders);
};
