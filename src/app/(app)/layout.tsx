import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Sidebar from "@/components/Sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles").select("display_name, is_owner, shop_slug").eq("id", user.id).single();

  // Shoppers (who signed in with an email code to reserve) only ever see the shop.
  if (!profile?.is_owner) redirect("/shop");

  const { count } = await supabase
    .from("requests").select("id", { count: "exact", head: true }).eq("status", "pending");

  return (
    <div className="flex min-h-screen md:h-screen md:overflow-hidden">
      <Sidebar name={profile?.display_name || user.email || "My Closet"} pending={count ?? 0} shopSlug={profile?.shop_slug ?? null} />
      <main className="min-w-0 flex-1 overflow-x-hidden md:overflow-y-auto">
        <div className="mx-auto max-w-5xl px-4 pb-10 pt-20 md:px-8 md:py-8">{children}</div>
      </main>
    </div>
  );
}
