import { describe, expect, it, vi } from "vitest";

const adminClient = { from: vi.fn() };
const repository = { listPublishedPosts: vi.fn() };
const createCmsAdminClient = vi.fn(() => adminClient);
const createSupabaseCmsRepository = vi.fn(() => repository);

vi.mock("../src/lib/cms/supabase", () => ({
  createCmsAdminClient,
}));

vi.mock("../src/lib/cms/repository", () => ({
  createSupabaseCmsRepository,
}));

describe("CMS page data", () => {
  it("creates a public page repository from the CMS admin client", async () => {
    const { createPageRepository } = await import("../src/lib/cms/page-data");

    expect(createPageRepository()).toBe(repository);
    expect(createCmsAdminClient).toHaveBeenCalledOnce();
    expect(createSupabaseCmsRepository).toHaveBeenCalledWith(adminClient);
  });
});
