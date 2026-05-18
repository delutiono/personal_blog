import { createSupabaseCmsRepository } from "./repository";
import { createCmsAdminClient } from "./supabase";

export function createPageRepository() {
  return createSupabaseCmsRepository(createCmsAdminClient());
}
