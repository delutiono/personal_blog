import type { SupabaseClient } from "@supabase/supabase-js";

export function mediaObjectPath(prefix: string, filename: string): string {
  const safeName = filename.toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
  return `${prefix}/${Date.now()}-${safeName}`;
}

export function getStoragePublicUrl(supabase: SupabaseClient, bucket: string, path: string): string {
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
