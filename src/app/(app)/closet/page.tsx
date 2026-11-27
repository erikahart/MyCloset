import { createClient } from "@/lib/supabase/server";
import ClosetBrowser from "@/components/ClosetBrowser";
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
      <ClosetBrowser items={items} />
    </>
  );
}
