import { createAdminClient } from "@/lib/supabase/admin";

/** Shop name + pickup info from the closet owner's profile (for public pages). */
export async function getShopInfo(): Promise<{ shopName: string; pickupInfo: string | null }> {
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("profiles").select("shop_name,pickup_info").eq("is_owner", true).limit(1).maybeSingle();
    return { shopName: data?.shop_name || "My Closet", pickupInfo: data?.pickup_info ?? null };
  } catch {
    return { shopName: "My Closet", pickupInfo: null };
  }
}
