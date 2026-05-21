import { createFixtureCmsRepository } from "./fixtures";
import { createSupabaseCmsRepository } from "./repository";
import { createCmsPublicClient } from "./supabase";

export function createPageRepository() {
  if (import.meta.env.CMS_DATA_SOURCE === "fixture") {
    return createFixtureCmsRepository();
  }

  return createSupabaseCmsRepository(createCmsPublicClient());
}
