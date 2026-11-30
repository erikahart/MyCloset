import { createClient } from "@/lib/supabase/server";
import ClosetBrowser from "@/components/ClosetBrowser";
import CleanupAll from "@/components/CleanupAll";
import { isCutout } from "@/lib/closet";
import { Eyebrow } from "@/components/ui";
import type { ClosetItem } from "@/types";

export const dynamic = "force-dynamic";

export default async function ClosetPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("closet_items").select("*").order("created_at", { ascending: false });
  const items = (data ?? []) as ClosetItem[];

  return (
    <>
      <Eyebrow>Wardrobe</Eyebrow>
      <h1 className="mb-4 font-display text-3xl">My closet</h1>
      <CleanupAll items={items.filter((i) => i.image_path && !isCutout(i.image_path) && i.status !== "sold" && i.status !== "donated")
        .map(({ id, user_id, image_path, title }) => ({ id, user_id, image_path, title }))} />
      <ClosetBrowser items={items} />
    </>
  );
}
