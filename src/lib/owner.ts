import { createAdminClient } from "@/lib/supabase/admin";

export type Owner = {
  id: string;
  shop_name: string;
  shop_slug: string;
  pickup_info: string | null;
};

const FIELDS = "id,shop_name,shop_slug,pickup_info,display_name";

type Row = { id: string; shop_name: string | null; shop_slug: string | null; pickup_info: string | null; display_name: string | null };

function toOwner(r: Row): Owner {
  const first = (r.display_name || "").trim().split(/\s+/)[0];
  return {
    id: r.id,
    shop_name: r.shop_name && r.shop_name !== "My Closet" ? r.shop_name : first ? `${first}'s Closet` : "My Closet",
    shop_slug: r.shop_slug || r.id,
    pickup_info: r.pickup_info,
  };
}

/** Every closet owner, for the shop directory. */
export async function getOwners(): Promise<Owner[]> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.from("profiles").select(FIELDS).eq("is_owner", true).order("created_at");
    if (error) console.error("owners error", error);
    return ((data ?? []) as Row[]).map(toOwner);
  } catch (err) {
    console.error("owners failed", err);
    return [];
  }
}

export async function getOwnerBySlug(slug: string): Promise<Owner | null> {
  try {
    const admin = createAdminClient();
    const { data } = await admin.from("profiles").select(FIELDS).eq("is_owner", true).eq("shop_slug", slug.toLowerCase()).maybeSingle();
    return data ? toOwner(data as Row) : null;
  } catch {
    return null;
  }
}

export async function getOwnerById(id: string): Promise<Owner | null> {
  try {
    const admin = createAdminClient();
    const { data } = await admin.from("profiles").select(FIELDS).eq("id", id).maybeSingle();
    return data ? toOwner(data as Row) : null;
  } catch {
    return null;
  }
}

export const shopHref = (o: Pick<Owner, "shop_slug">) => `/shop?u=${encodeURIComponent(o.shop_slug)}`;
