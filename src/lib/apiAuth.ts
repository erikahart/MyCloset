import { createClient } from "@/lib/supabase/server";

/** Returns the signed-in closet owner (or null). AI routes are owner-only so shoppers can't run up the bill. */
export async function requireOwner() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null };
  const { data: p } = await supabase.from("profiles").select("is_owner").eq("id", user.id).single();
  return { supabase, user: p?.is_owner ? user : null };
}
