import { createServerClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import type { CookieMethodsServer } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import type { AstroCookies } from "astro";

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL;
const publishableKey = import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = import.meta.env.SUPABASE_SECRET_KEY;

export function createCmsServerClient(request: Request, cookies: AstroCookies, responseHeaders: Headers) {
  const cookieOverlay = new Map(
    parseCookieHeader(request.headers.get("Cookie") ?? "").map((cookie) => [cookie.name, cookie.value ?? ""]),
  );

  return createServerClient(supabaseUrl, publishableKey, {
    cookies: {
      getAll() {
        return Array.from(cookieOverlay.entries()).map(([name, value]) => ({ name, value }));
      },
      setAll(cookieList, headersToSet) {
        for (const cookie of cookieList) {
          cookieOverlay.set(cookie.name, cookie.value);
          cookies.set(cookie.name, cookie.value, { path: "/", ...cookie.options });
        }

        for (const [name, value] of Object.entries(headersToSet)) {
          responseHeaders.set(name, value);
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

export function createCmsPublicClient() {
  return createClient(supabaseUrl, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function makeSetCookieHeader(name: string, value: string): string {
  // For non-Supabase manual response cookies only; Supabase auth cookies flow through createCmsServerClient.
  return serializeCookieHeader(name, value, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: import.meta.env.PROD,
  });
}
