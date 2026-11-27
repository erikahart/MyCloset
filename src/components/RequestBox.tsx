"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Loader2, Check, Mail, KeyRound } from "lucide-react";
import { btnPrimary, inp } from "@/components/ui";

/** Reserve (for sale) or claim (free) an item. Shoppers sign in with a 6-digit email code — no password. */
export default function RequestBox({
  itemId, itemTitle, kind, onHold,
}: { itemId: string; itemTitle: string; kind: "buy" | "claim"; onHold: boolean }) {
  const supabase = createClient();
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [emailInput, setEmailInput] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [phase, setPhase] = useState<"idle" | "sending" | "code" | "verifying" | "sending-request" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const verb = kind === "buy" ? "Reserve" : "Claim";

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => { setEmail(data.user?.email ?? null); setLoading(false); });
  }, [supabase]);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setPhase("sending"); setError(null);
    const { error } = await supabase.auth.signInWithOtp({ email: emailInput, options: { shouldCreateUser: true } });
    if (error) { setError(error.message); setPhase("idle"); return; }
    setPhase("code");
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setPhase("verifying"); setError(null);
    const token = code.trim();
    let res = await supabase.auth.verifyOtp({ email: emailInput, token, type: "email" });
    if (res.error) res = await supabase.auth.verifyOtp({ email: emailInput, token, type: "signup" });
    if (res.error || !res.data.user) { setError(res.error?.message ?? "That code didn't work. Try again."); setPhase("code"); return; }
    setEmail(res.data.user.email ?? emailInput);
    setPhase("idle");
  }

  async function submitRequest() {
    setPhase("sending-request"); setError(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setError("Please sign in first."); setPhase("idle"); return; }
    const { error } = await supabase.from("requests").insert({
      item_id: itemId, customer_id: user.id, customer_email: user.email,
      customer_name: name || null, note: note || null, kind, status: "pending",
    });
    if (error) { setError("Couldn't send that — the piece may no longer be available."); setPhase("idle"); return; }
    setPhase("done");
  }

  if (onHold) {
    return <div className="rounded-xl2 border border-line bg-rose-tint p-4 text-sm text-rose-deep">This piece is <strong>on hold</strong> for someone. Check back — it may free up.</div>;
  }
  if (loading) return <div className="flex items-center gap-2 text-sm text-ink-muted"><Loader2 className="animate-spin" size={16} /> Loading…</div>;

  if (phase === "done") {
    return (
      <div className="rounded-xl2 border border-sage/40 bg-sage-tint p-4 text-sm text-sage">
        <div className="flex items-center gap-2 font-medium"><Check size={16} /> Request sent!</div>
        <p className="mt-1">You&rsquo;re in line for &ldquo;{itemTitle}.&rdquo; I&rsquo;ll email you about pickup.</p>
      </div>
    );
  }

  if (email) {
    return (
      <div className="space-y-3 rounded-xl2 border border-line bg-paper-raised p-5 shadow-card">
        <div className="text-sm text-ink-muted">{verb === "Reserve" ? "Reserving" : "Claiming"} as <span className="font-medium text-ink">{email}</span></div>
        <input className={inp} placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
        <textarea className={`${inp} min-h-[72px] resize-y`} placeholder="Note (optional) — e.g. best times for pickup" value={note} onChange={(e) => setNote(e.target.value)} />
        {error && <p className="text-sm text-ember">{error}</p>}
        <button onClick={submitRequest} disabled={phase === "sending-request"} className={`${btnPrimary} w-full`}>
          {phase === "sending-request" ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} {verb} for pickup
        </button>
      </div>
    );
  }

  if (phase === "code" || phase === "verifying") {
    return (
      <form onSubmit={verifyCode} className="space-y-3 rounded-xl2 border border-line bg-paper-raised p-5 shadow-card">
        <div className="flex items-center gap-2 text-sm font-medium"><KeyRound size={16} className="text-rose-deep" /> Enter your code</div>
        <p className="text-sm text-ink-muted">We emailed a 6-digit code to <span className="font-medium text-ink">{emailInput}</span>.</p>
        <input className={`${inp} tracking-[0.4em]`} inputMode="numeric" autoComplete="one-time-code" placeholder="123456" value={code} onChange={(e) => setCode(e.target.value)} />
        {error && <p className="text-sm text-ember">{error}</p>}
        <button type="submit" disabled={phase === "verifying"} className={`${btnPrimary} w-full`}>
          {phase === "verifying" ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Verify &amp; continue
        </button>
        <button type="button" onClick={() => { setPhase("idle"); setCode(""); setError(null); }} className="text-xs text-ink-muted hover:text-ink">Use a different email</button>
      </form>
    );
  }

  return (
    <form onSubmit={sendCode} className="space-y-3 rounded-xl2 border border-line bg-paper-raised p-5 shadow-card">
      <div className="text-sm font-medium">{verb} this for pickup</div>
      <p className="text-sm text-ink-muted">Enter your email — we&rsquo;ll send a 6-digit code, no password needed.</p>
      <input className={inp} type="email" required placeholder="you@example.com" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} />
      {error && <p className="text-sm text-ember">{error}</p>}
      <button type="submit" disabled={phase === "sending"} className={`${btnPrimary} w-full`}>
        {phase === "sending" ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />} Email me a code
      </button>
    </form>
  );
}
