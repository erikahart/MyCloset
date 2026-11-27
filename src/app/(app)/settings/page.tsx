"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { geocode } from "@/lib/weather";
import { Eyebrow, Field, btnPrimary, inp } from "@/components/ui";
import { Check, Loader2 } from "lucide-react";

export default function SettingsPage() {
  const supabase = createClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [shop, setShop] = useState("");
  const [pickup, setPickup] = useState("");
  const [home, setHome] = useState("");
  const [savedHome, setSavedHome] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      setName(data?.display_name ?? ""); setShop(data?.shop_name ?? "My Closet");
      setPickup(data?.pickup_info ?? ""); setHome(data?.home_place ?? ""); setSavedHome(data?.home_place ?? "");
    })();
  }, [supabase]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setBusy(true); setMsg(null);
    const patch: Record<string, unknown> = {
      display_name: name.trim() || null, shop_name: shop.trim() || "My Closet", pickup_info: pickup.trim() || null,
    };
    if (home.trim() && home.trim() !== savedHome) {
      const p = await geocode(home);
      if (!p) { setBusy(false); setMsg("Couldn't find that home location — try a city or ZIP."); return; }
      Object.assign(patch, { home_place: p.name, home_lat: p.lat, home_lon: p.lon });
      setHome(p.name); setSavedHome(p.name);
    }
    const { error } = await supabase.from("profiles").update(patch).eq("id", userId);
    setBusy(false);
    setMsg(error ? error.message : "Saved");
  }

  return (
    <>
      <Eyebrow>Settings</Eyebrow>
      <h1 className="mb-6 font-display text-3xl">Settings</h1>
      <form onSubmit={save} className="max-w-xl space-y-4 rounded-xl2 border border-line bg-paper-raised p-5 shadow-card">
        <Field label="Your name"><input className={inp} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Home city or ZIP (weather backup when location is off)">
          <input className={inp} placeholder="e.g. 43215" value={home} onChange={(e) => setHome(e.target.value)} />
        </Field>
        <Field label="Shop name (shown to shoppers)"><input className={inp} value={shop} onChange={(e) => setShop(e.target.value)} /></Field>
        <Field label="Pickup details (shown on your shop)">
          <textarea className={`${inp} min-h-[84px] resize-y`} placeholder="e.g. Porch pickup in Clintonville, weekday evenings. I'll email you to set a time."
            value={pickup} onChange={(e) => setPickup(e.target.value)} />
        </Field>
        {msg && <p className={`text-sm ${msg === "Saved" ? "text-sage" : "text-ember"}`}>{msg}</p>}
        <button disabled={busy} className={`${btnPrimary} w-full`}>
          {busy ? <Loader2 size={17} className="animate-spin" /> : <Check size={17} />} Save
        </button>
      </form>
    </>
  );
}
