import type { SupabaseClient } from "@supabase/supabase-js";
import { photoUrl, isCutout } from "@/lib/closet";
import { cutout, extFor } from "@/lib/cutout";

/**
 * Replace an item's photo with a background-removed cutout.
 * Uploads the new file, points the item at it, then deletes the old photo.
 * Returns the new path.
 */
export async function cleanupItemPhoto(
  supabase: SupabaseClient,
  item: { id: string; user_id: string; image_path: string | null },
  onProgress?: (label: string) => void,
): Promise<string> {
  if (!item.image_path) throw new Error("No photo");
  if (isCutout(item.image_path)) return item.image_path;
  const res = await fetch(photoUrl(item.image_path)!, { cache: "no-store" });
  if (!res.ok) throw new Error("Couldn't load the photo");
  const cut = await cutout(await res.blob(), onProgress);
  const path = `${item.user_id}/${crypto.randomUUID()}.${extFor(cut)}`;
  const { error: upErr } = await supabase.storage.from("closet-photos").upload(path, cut, { contentType: cut.type });
  if (upErr) throw upErr;
  const { error } = await supabase.from("closet_items").update({ image_path: path }).eq("id", item.id);
  if (error) {
    await supabase.storage.from("closet-photos").remove([path]);
    throw error;
  }
  await supabase.storage.from("closet-photos").remove([item.image_path]);
  return path;
}
