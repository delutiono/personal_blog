import type { AstroCookies } from "astro";

import { createCmsServerClient } from "./supabase";

export function isAdminEmail(email: string | null | undefined, adminEmail = import.meta.env.ADMIN_EMAIL): boolean {
  if (!email || !adminEmail) {
    return false;
  }

  return email.trim().toLowerCase() === adminEmail.trim().toLowerCase();
}

export async function getCurrentUser(request: Request, cookies: AstroCookies, responseHeaders?: Headers) {
  const { data, error } = await createCmsServerClient(request, cookies, responseHeaders).auth.getUser();

  if (error) {
    return null;
  }

  return data.user;
}

export async function requireAdmin(
  request: Request,
  cookies: AstroCookies,
  responseHeaders?: Headers,
): Promise<{ email: string }> {
  const user = await getCurrentUser(request, cookies, responseHeaders);

  if (!user || !isAdminEmail(user.email)) {
    throw new Response("Forbidden", { status: 403 });
  }

  return { email: user.email ?? "" };
}
