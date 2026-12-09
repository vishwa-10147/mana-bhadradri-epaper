import type { SupabaseClient } from "@supabase/supabase-js";

export const BUCKET = "epaper";

// Deletes every file in one issue folder (folders are flat: full.pdf, p1.webp, p1-thumb.webp ...).
export async function removeFolder(supabase: SupabaseClient, folder: string) {
  const { data, error } = await supabase.storage.from(BUCKET).list(folder, { limit: 1000 });
  if (error) throw error;
  if (!data.length) return;
  const { error: rmError } = await supabase.storage
    .from(BUCKET)
    .remove(data.map((f) => `${folder}/${f.name}`));
  if (rmError) throw rmError;
}
