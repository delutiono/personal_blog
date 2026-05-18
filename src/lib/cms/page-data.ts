import { createSupabaseCmsRepository } from "./repository";
import { createCmsPublicClient } from "./supabase";

export function createPageRepository() {
  return createSupabaseCmsRepository(createCmsPublicClient());
}
