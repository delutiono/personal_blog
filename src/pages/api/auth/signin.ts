import type { APIRoute } from "astro";
import { isAdminEmail } from "../../../lib/cms/auth";
import { createCmsServerClient } from "../../../lib/cms/supabase";

function redirectWithHeaders(location: string, headers: Headers) {
  headers.set("Location", location);
  return new Response(null, { status: 303, headers });
}

export const POST: APIRoute = async ({ request, cookies }) => {
  const formData = await request.formData();
  const email = formData.get("email")?.toString() ?? "";
  const password = formData.get("password")?.toString() ?? "";

  if (!email || !password) {
    return new Response("邮箱和密码必填", { status: 400 });
  }

  const responseHeaders = new Headers();
  const supabase = createCmsServerClient(request, cookies, responseHeaders);
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !isAdminEmail(data.user?.email)) {
    if (!error) {
      await supabase.auth.signOut();
    }

    return new Response("邮箱或密码错误", { status: 401, headers: responseHeaders });
  }

  return redirectWithHeaders("/admin/", responseHeaders);
};
