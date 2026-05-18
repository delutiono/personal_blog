import { describe, expect, it, vi } from "vitest";

const publicClient = { from: vi.fn() };
const repository = { listPublishedPosts: vi.fn() };
const createCmsPublicClient = vi.fn(() => publicClient);
const createSupabaseCmsRepository = vi.fn(() => repository);

vi.mock("../src/lib/cms/supabase", () => ({
  createCmsPublicClient,
}));

vi.mock("../src/lib/cms/repository", () => ({
  createSupabaseCmsRepository,
}));

describe("CMS page data", () => {
  it("creates a public page repository from the CMS public client", async () => {
    const { createPageRepository } = await import("../src/lib/cms/page-data");

    expect(createPageRepository()).toBe(repository);
    expect(createCmsPublicClient).toHaveBeenCalledOnce();
    expect(createSupabaseCmsRepository).toHaveBeenCalledWith(publicClient);
  });
});
