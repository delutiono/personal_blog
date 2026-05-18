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

  if (!isAdminEmail(email)) {
    return new Response("该邮箱不是管理员", { status: 403 });
  }

  const responseHeaders = new Headers();
  const supabase = createCmsServerClient(request, cookies, responseHeaders);
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return new Response(error.message, { status: 401, headers: responseHeaders });
  }

  return redirectWithHeaders("/admin/", responseHeaders);
};
