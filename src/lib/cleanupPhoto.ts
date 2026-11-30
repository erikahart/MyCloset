import type { SupabaseClient } from "@supabase/supabase-js";
import { photoUrl, isCutout, originalOf } from "@/lib/closet";
import { cutout, cutPathFor } from "@/lib/cutout";
import { prepareImage } from "@/lib/prepareImage";

type Item = { id: string; user_id: string; image_path: string | null };
const BUCKET = "closet-photos";

async function upload(supabase: SupabaseClient, path: string, blob: Blob) {
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: blob.type || "image/jpeg", upsert: true });
  if (error) throw error;
}

async function setPath(supabase: SupabaseClient, id: string, path: string) {
  const { error } = await supabase.from("closet_items").update({ image_path: path }).eq("id", id);
  if (error) throw error;
}

/**
 * Remove the background from an item's photo. The original photo is KEPT
 * (abc.jpg stays, abc.cut.webp is added) so it can be restored any time.
 * Also works on a cutout that still has its original — that re-does the cutout.
 */
export async function cleanupItemPhoto(
  supabase: SupabaseClient, item: Item, onProgress?: (label: string) => void, quality: "fast" | "best" = "fast",
): Promise<string> {
  if (!item.image_path) throw new Error("No photo");
  const original = isCutout(item.image_path) ? originalOf(item.image_path) : item.image_path;
  if (!original) return item.image_path; // older cutout without a saved original
  const res = await fetch(photoUrl(original)!, { cache: "no-store" });
  if (!res.ok) throw new Error("Couldn't load the original photo");
  const cut = await cutout(await res.blob(), onProgress, quality);
  const path = cutPathFor(original, cut);
  await upload(supabase, path, cut);
  await setPath(supabase, item.id, path);
  if (item.image_path !== original && item.image_path !== path) await supabase.storage.from(BUCKET).remove([item.image_path]);
  return path;
}

/** Switch back to the original photo (keeps the cutout file out of the way by deleting it). */
export async function restoreOriginalPhoto(supabase: SupabaseClient, item: Item): Promise<string> {
  const original = originalOf(item.image_path);
  if (!original) throw new Error("The original photo for this item wasn't kept.");
  await setPath(supabase, item.id, original);
  await supabase.storage.from(BUCKET).remove([item.image_path!]);
  return original;
}

/** Replace an item's photo with a new one (background removed, original kept). */
export async function replaceItemPhoto(
  supabase: SupabaseClient, item: Item, file: File, onProgress?: (label: string) => void,
): Promise<string> {
  const { blob } = await prepareImage(file);
  const original = `${item.user_id}/${crypto.randomUUID()}.jpg`;
  await upload(supabase, original, blob);
  let path = original;
  try {
    onProgress?.("Removing background…");
    const cut = await cutout(blob, onProgress);
    path = cutPathFor(original, cut);
    await upload(supabase, path, cut);
  } catch {
    path = original; // keep the plain photo if the cutout fails
  }
  await setPath(supabase, item.id, path);
  await removeItemPhotos(supabase, item.image_path);
  return path;
}

/** Delete a photo and, if it's a cutout, the original kept next to it. */
export async function removeItemPhotos(supabase: SupabaseClient, path: string | null | undefined) {
  if (!path) return;
  const files = [path, originalOf(path)].filter(Boolean) as string[];
  await supabase.storage.from(BUCKET).remove(files);
}
