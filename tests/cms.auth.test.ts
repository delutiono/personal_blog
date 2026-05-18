import { beforeEach, describe, expect, it, vi } from "vitest";
import { isAdminEmail } from "../src/lib/cms/auth";
import { createCmsServerClient } from "../src/lib/cms/supabase";

type CapturedCookieMethods = {
  getAll: () => { name: string; value: string }[];
  setAll: (
    cookies: { name: string; value: string; options?: Record<string, unknown> }[],
    headersToSet: Record<string, string>,
  ) => void;
};

const serverClientState = vi.hoisted(() => ({
  cookieMethods: undefined as CapturedCookieMethods | undefined,
}));

vi.mock("@supabase/ssr", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@supabase/ssr")>();

  return {
    ...actual,
    createServerClient: vi.fn((...args: Parameters<typeof actual.createServerClient>) => {
      serverClientState.cookieMethods = args[2].cookies as CapturedCookieMethods;
      return {};
    }),
  };
});

describe("CMS auth helpers", () => {
  beforeEach(() => {
    serverClientState.cookieMethods = undefined;
  });

  it("matches administrator email case-insensitively", () => {
    expect(isAdminEmail("Owner@Example.com", "owner@example.com")).toBe(true);
  });

  it("rejects empty or different emails", () => {
    expect(isAdminEmail("", "owner@example.com")).toBe(false);
    expect(isAdminEmail("editor@example.com", "owner@example.com")).toBe(false);
  });

  it("copies Supabase cookie response headers into the required response headers", () => {
    const request = new Request("https://example.com", {
      headers: { Cookie: "sb-old=old-value" },
    });
    const responseHeaders = new Headers();
    const cookieWrites: { name: string; value: string; options: Record<string, unknown> }[] = [];
    const cookies = {
      set(name: string, value: string, options: Record<string, unknown>) {
        cookieWrites.push({ name, value, options });
      },
    };

    createCmsServerClient(request, cookies as never, responseHeaders);

    expect(serverClientState.cookieMethods?.getAll()).toEqual([{ name: "sb-old", value: "old-value" }]);

    serverClientState.cookieMethods?.setAll(
      [{ name: "sb-new", value: "new-value", options: { httpOnly: true } }],
      { "cache-control": "no-store" },
    );

    expect(responseHeaders.get("cache-control")).toBe("no-store");
    expect(cookieWrites).toEqual([
      {
        name: "sb-new",
        value: "new-value",
        options: { path: "/", httpOnly: true },
      },
    ]);
    expect(serverClientState.cookieMethods?.getAll()).toEqual([
      { name: "sb-old", value: "old-value" },
      { name: "sb-new", value: "new-value" },
    ]);
  });
});
