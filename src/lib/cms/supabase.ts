import { createBrowserClient, createServerClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import type { CookieMethodsServer } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { AstroCookies } from "astro";

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL;
const publishableKey = import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = import.meta.env.SUPABASE_SECRET_KEY;

export function createCmsBrowserClient() {
  return createBrowserClient(supabaseUrl, publishableKey);
}

export function createCmsServerClient(request: Request, cookies: AstroCookies) {
  return createServerClient(supabaseUrl, publishableKey, {
    cookies: {
      getAll() {
        return parseCookieHeader(request.headers.get("Cookie") ?? "").map((cookie) => ({
          name: cookie.name,
          value: cookie.value ?? "",
        }));
      },
      setAll(cookieList) {
        for (const cookie of cookieList) {
          cookies.set(cookie.name, cookie.value, { path: "/", ...cookie.options });
        }
      },
    } satisfies CookieMethodsServer,
  });
}

export function createCmsAdminClient() {
  return createClient(supabaseUrl, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function makeSetCookieHeader(name: string, value: string): string {
  return serializeCookieHeader(name, value, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: import.meta.env.PROD,
  });
}
