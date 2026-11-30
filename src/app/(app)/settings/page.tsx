"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { geocode } from "@/lib/weather";
import { Eyebrow, Field, btnPrimary, btnGhost, inp } from "@/components/ui";
import { Check, Loader2, Copy, UserPlus, X, Link2 } from "lucide-react";

const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;

type Invite = { email: string; created_at: string; joined: boolean };

export default function SettingsPage() {
  const supabase = createClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [name, setName] = useState("");
  const [shop, setShop] = useState("");
  const [slug, setSlug] = useState("");
  const [pickup, setPickup] = useState("");
  const [home, setHome] = useState("");
  const [savedHome, setSavedHome] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [invites, setInvites] = useState<Invite[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteMsg, setInviteMsg] = useState<string | null>(null);
  const [inviteBusy, setInviteBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      setName(data?.display_name ?? ""); setShop(data?.shop_name ?? "My Closet");
      setSlug(data?.shop_slug ?? "");
      setPickup(data?.pickup_info ?? ""); setHome(data?.home_place ?? ""); setSavedHome(data?.home_place ?? "");
      setIsAdmin(!!data?.is_admin);
      if (data?.is_admin) loadInvites();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadInvites() {
    const { data } = await supabase.from("closet_invites").select("email,created_at").order("created_at");
    const list = (data ?? []) as { email: string; created_at: string }[];
    // Has each invited friend created their closet yet?
    const { data: joined } = await supabase.rpc("invites_joined");
    const done = new Set<string>(((joined ?? []) as { email: string }[]).map((j) => j.email));
    setInvites(list.map((i) => ({ ...i, joined: done.has(i.email) })));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setBusy(true); setMsg(null);
    const cleanSlug = slug.trim().toLowerCase();
    if (!SLUG_RE.test(cleanSlug)) {
      setBusy(false);
      setMsg("Shop link: 3–30 characters, lowercase letters, numbers and dashes only.");
      return;
    }
    const patch: Record<string, unknown> = {
      display_name: name.trim() || null, shop_name: shop.trim() || "My Closet", pickup_info: pickup.trim() || null,
      shop_slug: cleanSlug,
    };
    if (home.trim() && home.trim() !== savedHome) {
      const p = await geocode(home);
      if (!p) { setBusy(false); setMsg("Couldn't find that home location — try a city or ZIP."); return; }
      Object.assign(patch, { home_place: p.name, home_lat: p.lat, home_lon: p.lon });
      setHome(p.name); setSavedHome(p.name);
    }
    const { error } = await supabase.from("profiles").update(patch).eq("id", userId);
    setBusy(false);
    if (error) {
      setMsg(error.code === "23505" ? "That shop link is taken — try another." : error.message);
      return;
    }
    setSlug(cleanSlug);
    setMsg("Saved");
  }

  async function addInvite(e: React.FormEvent) {
    e.preventDefault();
    const email = inviteEmail.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) { setInviteMsg("Enter a valid email."); return; }
    setInviteBusy(true); setInviteMsg(null);
    const { error } = await supabase.from("closet_invites").insert({ email, invited_by: userId });
    setInviteBusy(false);
    if (error) { setInviteMsg(error.code === "23505" ? "Already invited." : error.message); return; }
    setInviteEmail("");
    setInviteMsg(`Invited ${email}. Send them the sign-up link below.`);
    loadInvites();
  }

  async function removeInvite(email: string) {
    await supabase.from("closet_invites").delete().eq("email", email);
    loadInvites();
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const shopUrl = `${origin}/shop?u=${slug || "…"}`;
  const signupUrl = `${origin}/login`;

  function copy(text: string) {
    navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); });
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
        <Field label="Shop link">
          <div className="flex items-center overflow-hidden rounded-lg border border-line bg-paper focus-within:border-rose focus-within:ring-2 focus-within:ring-rose/20">
            <span className="whitespace-nowrap pl-3 text-sm text-ink-muted">/shop?u=</span>
            <input className="w-full bg-transparent px-1 py-2 text-sm outline-none" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} />
          </div>
        </Field>
        <Field label="Pickup details (shown on your shop)">
          <textarea className={`${inp} min-h-[84px] resize-y`} placeholder="e.g. Porch pickup in Clintonville, weekday evenings. I'll email you to set a time."
            value={pickup} onChange={(e) => setPickup(e.target.value)} />
        </Field>
        {msg && <p className={`text-sm ${msg === "Saved" ? "text-sage" : "text-ember"}`}>{msg}</p>}
        <button disabled={busy} className={`${btnPrimary} w-full`}>
          {busy ? <Loader2 size={17} className="animate-spin" /> : <Check size={17} />} Save
        </button>
      </form>

      <div className="mt-4 flex max-w-xl items-center gap-2 rounded-xl2 border border-line bg-paper-raised p-4 shadow-card">
        <Link2 size={17} className="flex-shrink-0 text-rose" />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium uppercase tracking-wide text-ink-muted">Your shop</div>
          <div className="truncate text-sm">{shopUrl}</div>
        </div>
        <button type="button" onClick={() => copy(shopUrl)} className={btnGhost}><Copy size={15} /> {copied ? "Copied" : "Copy"}</button>
      </div>

      {isAdmin && (
        <section className="mt-8 max-w-xl">
          <h2 className="font-display text-2xl">Invite friends</h2>
          <p className="mb-3 mt-1 text-sm text-ink-muted">
            Invited friends get their own private closet and their own shop link. Their outfit ideas and photo tagging use your AI account.
          </p>
          <div className="rounded-xl2 border border-line bg-paper-raised p-5 shadow-card">
            <form onSubmit={addInvite} className="flex gap-2">
              <input className={inp} type="email" placeholder="friend@example.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} />
              <button disabled={inviteBusy} className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-ink px-4 text-sm font-medium text-paper disabled:opacity-60">
                {inviteBusy ? <Loader2 size={15} className="animate-spin" /> : <UserPlus size={15} />} Invite
              </button>
            </form>
            {inviteMsg && <p className={`mt-2 text-sm ${inviteMsg.startsWith("Invited") ? "text-sage" : "text-ember"}`}>{inviteMsg}</p>}

            {invites.length > 0 && (
              <ul className="mt-4 divide-y divide-line">
                {invites.map((i) => (
                  <li key={i.email} className="flex items-center gap-2 py-2.5 text-sm">
                    <span className="min-w-0 flex-1 truncate">{i.email}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${i.joined ? "bg-sage-tint text-sage" : "bg-paper-sunk text-ink-muted"}`}>
                      {i.joined ? "Joined" : "Invited"}
                    </span>
                    {!i.joined && (
                      <button onClick={() => removeInvite(i.email)} aria-label={`Remove ${i.email}`} className="rounded p-1 text-ink-muted hover:bg-paper-sunk">
                        <X size={15} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 rounded-lg bg-paper-sunk p-3 text-sm text-ink-soft">
              <div className="mb-1 font-medium text-ink">How they join</div>
              Send them <button type="button" onClick={() => copy(signupUrl)} className="text-rose-deep underline underline-offset-2">{signupUrl}</button> — they tap
              <em> Invited? Create your closet</em> and sign up with the email you invited.
            </div>
          </div>
        </section>
      )}
    </>
  );
}
