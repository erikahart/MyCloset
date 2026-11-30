import { createAdminClient } from "@/lib/supabase/admin";

export type ShopItem = {
  id: string;
  title: string;
  category: string;
  subcategory: string | null;
  colors: string[];
  brand: string | null;
  size: string | null;
  condition: string | null;
  shop_description: string | null;
  price: number | null;
  status: "resell" | "donate";
  image_path: string | null;
  created_at: string;
  user_id: string;
};

const FIELDS = "id,title,category,subcategory,colors,brand,size,condition,shop_description,price,status,image_path,created_at,user_id";

/** Items on the public shop + which ones already have an active request. Uses the service role, selecting only public-safe columns. */
export async function getShopItems(ownerId?: string): Promise<{ items: ShopItem[]; held: Set<string>; error: string | null }> {
  const held = new Set<string>();
  try {
    const admin = createAdminClient();
    let q = admin.from("closet_items").select(FIELDS).in("status", ["resell", "donate"]);
    if (ownerId) q = q.eq("user_id", ownerId);
    const { data, error } = await q.order("created_at", { ascending: false });
    if (error) {
      console.error("shop items error", error);
      return { items: [], held, error: `${error.code ?? ""} ${error.message}`.trim() };
    }
    const items = (data ?? []) as ShopItem[];
    if (items.length) {
      const { data: reqs, error: rErr } = await admin.from("requests").select("item_id").in("item_id", items.map((i) => i.id)).in("status", ["pending", "confirmed"]);
      if (rErr) console.error("shop requests error", rErr);
      reqs?.forEach((r) => held.add((r as { item_id: string }).item_id));
    }
    return { items, held, error: null };
  } catch (err) {
    console.error("shop items failed", err);
    return { items: [], held, error: err instanceof Error ? err.message : "Unknown error" };
  }
}

export async function getShopItem(id: string): Promise<{ item: ShopItem | null; held: boolean }> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.from("closet_items").select(FIELDS).eq("id", id).in("status", ["resell", "donate"]).maybeSingle();
    if (error) console.error("shop item error", error);
    if (!data) return { item: null, held: false };
    const { data: reqs } = await admin.from("requests").select("id").eq("item_id", id).in("status", ["pending", "confirmed"]);
    return { item: data as ShopItem, held: (reqs ?? []).length > 0 };
  } catch (err) {
    console.error("shop item failed", err);
    return { item: null, held: false };
  }
}
