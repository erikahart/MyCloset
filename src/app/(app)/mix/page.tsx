"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { photoUrl } from "@/lib/closet";
import { Eyebrow, btnGhost } from "@/components/ui";
import type { ClosetItem } from "@/types";
import { ChevronLeft, ChevronRight, Shuffle, Check, Loader2, Lock, Unlock, Sparkles } from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Reels                                                              */
/* ------------------------------------------------------------------ */

type ReelKey = "top" | "bottom" | "shoes" | "layer";
const REELS: { key: ReelKey; label: string; cats: string[]; optional?: boolean }[] = [
  { key: "layer", label: "Layer", cats: ["Outerwear"], optional: true },
  { key: "top", label: "Top", cats: ["Tops", "Sweaters", "Dresses", "Jumpsuits", "Activewear", "Loungewear"] },
  { key: "bottom", label: "Bottom", cats: ["Bottoms"] },
  { key: "shoes", label: "Shoes", cats: ["Shoes"] },
];
const ONE_PIECE = ["Dresses", "Jumpsuits"];

/* ------------------------------------------------------------------ */
/*  The closet computer's verdict (runs on the phone — no AI cost)     */
/* ------------------------------------------------------------------ */

const NEUTRALS = [
  "black", "white", "cream", "ivory", "off-white", "beige", "tan", "camel", "khaki", "taupe",
  "gray", "grey", "charcoal", "navy", "denim", "indigo", "brown", "chocolate", "nude", "silver", "gold",
];
const isNeutral = (c: string) => NEUTRALS.some((n) => c.toLowerCase().includes(n));
const mainColor = (i?: ClosetItem | null) => (i?.colors?.[0] ?? "").toLowerCase();
const patterned = (i?: ClosetItem | null) => !!i?.pattern && !/solid|plain|none/i.test(i.pattern);

type Verdict = { score: number; match: boolean; lines: string[] };

function judge(pieces: ClosetItem[]): Verdict {
  const lines: string[] = [];
  let score = 100;

  // Color
  const loud = pieces.filter((p) => mainColor(p) && !isNeutral(mainColor(p)));
  const loudColors = Array.from(new Set(loud.map(mainColor)));
  if (loudColors.length <= 1) lines.push(loudColors.length ? `COLOR ....... ${loudColors[0].toUpperCase()} POP ON NEUTRALS ✓` : "COLOR ....... CLEAN NEUTRALS ✓");
  else if (loudColors.length === 2) { score -= 15; lines.push(`COLOR ....... ${loudColors.join(" + ").toUpperCase()} — BOLD`); }
  else { score -= 35; lines.push("COLOR ....... TOO MANY COLORS ✗"); }

  // Pattern
  const pats = pieces.filter(patterned);
  if (pats.length >= 2) { score -= 30; lines.push("PATTERN ..... PATTERNS COMPETING ✗"); }
  else lines.push(pats.length ? `PATTERN ..... ONE ${pats[0].pattern!.toUpperCase()} STATEMENT ✓` : "PATTERN ..... SOLIDS ✓");

  // Dressiness
  const f = pieces.map((p) => p.formality).filter((n): n is number => !!n);
  const fSpread = f.length ? Math.max(...f) - Math.min(...f) : 0;
  if (fSpread >= 3) { score -= 35; lines.push("DRESSINESS .. TOO DRESSY + TOO CASUAL ✗"); }
  else if (fSpread === 2) { score -= 12; lines.push("DRESSINESS .. HIGH-LOW MIX — WORKS IF ON PURPOSE"); }
  else lines.push("DRESSINESS .. SAME LEVEL ✓");

  // Season
  const seasons = pieces.map((p) => p.seasons).filter((s) => s?.length);
  const shared = seasons.length ? seasons.reduce((a, b) => a.filter((x) => b.includes(x))) : [];
  if (seasons.length >= 2 && shared.length === 0) { score -= 20; lines.push("SEASON ...... MIXED SEASONS ✗"); }
  else if (shared.length) lines.push(`SEASON ...... ${shared.map((s) => s.toUpperCase()).join("/")} ✓`);

  score = Math.max(0, Math.min(100, score));
  return { score, match: score >= 70, lines };
}

/* ------------------------------------------------------------------ */

export default function MixPage() {
  const supabase = createClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [byReel, setByReel] = useState<Record<ReelKey, ClosetItem[]>>({ top: [], bottom: [], shoes: [], layer: [] });
  const [idx, setIdx] = useState<Record<ReelKey, number>>({ top: 0, bottom: 0, shoes: 0, layer: -1 });
  const [locked, setLocked] = useState<Record<ReelKey, boolean>>({ top: false, bottom: false, shoes: false, layer: false });
  const [spinning, setSpinning] = useState(false);
  const [loading, setLoading] = useState(true);
  const [logged, setLogged] = useState(false);
  const timers = useRef<ReturnType<typeof setInterval>[]>([]);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id ?? null);
      const { data } = await supabase.from("closet_items").select("*").eq("status", "closet");
      const items = (data ?? []) as ClosetItem[];
      const r = { top: [], bottom: [], shoes: [], layer: [] } as Record<ReelKey, ClosetItem[]>;
      for (const reel of REELS) r[reel.key] = items.filter((i) => reel.cats.includes(i.category));
      setByReel(r);
      setLoading(false);
    })();
    return () => timers.current.forEach(clearInterval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = (k: ReelKey) => (idx[k] >= 0 ? byReel[k][idx[k]] : null) ?? null;
  const top = current("top");
  const onePiece = !!top && ONE_PIECE.includes(top.category);
  const outfit = [current("layer"), top, onePiece ? null : current("bottom"), current("shoes")].filter(Boolean) as ClosetItem[];
  const verdict = outfit.length >= 2 ? judge(outfit) : null;

  function step(k: ReelKey, dir: 1 | -1) {
    const n = byReel[k].length;
    if (!n) return;
    setLogged(false);
    setIdx((s) => {
      const optional = REELS.find((r) => r.key === k)!.optional;
      const min = optional ? -1 : 0;
      let next = s[k] + dir;
      if (next > n - 1) next = min;
      if (next < min) next = n - 1;
      return { ...s, [k]: next };
    });
  }

  function spin(untilMatch = false) {
    if (spinning) return;
    setSpinning(true); setLogged(false);
    timers.current.forEach(clearInterval);
    timers.current = [];

    const keys = REELS.map((r) => r.key).filter((k) => !locked[k] && byReel[k].length);
    const pick = (k: ReelKey) => {
      const n = byReel[k].length;
      const optional = REELS.find((r) => r.key === k)!.optional;
      return optional && Math.random() < 0.35 ? -1 : Math.floor(Math.random() * n);
    };

    // Decide where the reels land (re-roll a few times if hunting for a match).
    let final = { ...idx };
    for (let tries = 0; tries < (untilMatch ? 40 : 1); tries++) {
      const cand = { ...idx };
      keys.forEach((k) => { cand[k] = pick(k); });
      final = cand;
      if (!untilMatch) break;
      const t = cand.top >= 0 ? byReel.top[cand.top] : null;
      const one = !!t && ONE_PIECE.includes(t.category);
      const pieces = [
        cand.layer >= 0 ? byReel.layer[cand.layer] : null, t,
        one ? null : byReel.bottom[cand.bottom], byReel.shoes[cand.shoes],
      ].filter(Boolean) as ClosetItem[];
      if (pieces.length >= 2 && judge(pieces).match) break;
    }

    // Animate: each reel flickers, then stops one after another.
    keys.forEach((k, i) => {
      const t = setInterval(() => {
        setIdx((s) => ({ ...s, [k]: Math.floor(Math.random() * byReel[k].length) }));
      }, 70);
      timers.current.push(t);
      setTimeout(() => {
        clearInterval(t);
        setIdx((s) => ({ ...s, [k]: final[k] }));
        if (i === keys.length - 1) setSpinning(false);
      }, 700 + i * 350);
    });
    if (!keys.length) setSpinning(false);
  }

  async function wear() {
    if (!userId || !outfit.length) return;
    const today = new Date().toISOString().slice(0, 10);
    await supabase.from("outfit_log").insert({ user_id: userId, item_ids: outfit.map((o) => o.id), event: "Mix & match", worn_on: today });
    await Promise.all(outfit.map((o) =>
      supabase.from("closet_items").update({ times_worn: (o.times_worn ?? 0) + 1, last_worn: today }).eq("id", o.id),
    ));
    setLogged(true);
  }

  if (loading) return <div className="flex items-center gap-2 text-ink-muted"><Loader2 className="animate-spin" size={18} /> Loading your closet…</div>;

  const missing = REELS.filter((r) => !r.optional && !byReel[r.key].length).map((r) => r.label.toLowerCase());

  return (
    <>
      <Eyebrow>Closet computer</Eyebrow>
      <h1 className="mb-2 font-display text-3xl">Mix &amp; match</h1>
      <p className="mb-5 text-sm text-ink-muted">Spin the rack, flip through each row, lock the pieces you love — the closet computer calls it.</p>

      {missing.length > 0 && (
        <p className="mb-4 rounded-lg bg-rose-tint px-4 py-2.5 text-sm text-rose-deep">
          Add some {missing.join(", ")} to fill every row — <Link href="/add" className="underline underline-offset-2">add to closet</Link>.
        </p>
      )}

      <div className="flex flex-col gap-4 md:grid md:grid-cols-[1fr_minmax(0,340px)] md:gap-5">
        {/* The rack */}
        <div className="order-3 space-y-3 md:order-none md:col-start-1 md:row-start-1">
          {REELS.map((r) => {
            const list = byReel[r.key];
            const item = current(r.key);
            const hidden = r.key === "bottom" && onePiece;
            const url = photoUrl(item?.image_path);
            return (
              <div key={r.key} className={`flex items-center gap-2 rounded-xl2 border border-line bg-paper-raised p-2 shadow-card transition-opacity ${hidden ? "opacity-40" : ""}`}>
                <button onClick={() => step(r.key, -1)} disabled={!list.length || hidden || spinning} aria-label={`Previous ${r.label}`} className="rounded-lg p-2 text-ink-soft hover:bg-paper-sunk disabled:opacity-30">
                  <ChevronLeft size={22} />
                </button>

                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className={`h-20 w-16 flex-shrink-0 md:h-24 md:w-20 overflow-hidden rounded-lg bg-paper-sunk ${spinning && !locked[r.key] ? "blur-[1px]" : ""}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {url && !hidden && <img src={url} alt={item?.title ?? ""} className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-rose-deep">{r.label}</div>
                    <div className="line-clamp-2 text-sm font-medium">
                      {hidden ? "Not needed with a one-piece" : item ? item.title : r.optional ? "No layer" : list.length ? "—" : `No ${r.label.toLowerCase()}s yet`}
                    </div>
                    {list.length > 0 && !hidden && <div className="text-xs text-ink-muted">{idx[r.key] >= 0 ? idx[r.key] + 1 : 0} of {list.length}</div>}
                  </div>
                </div>

                <button onClick={() => setLocked((l) => ({ ...l, [r.key]: !l[r.key] }))} disabled={hidden} aria-label={locked[r.key] ? "Unlock" : "Lock"}
                  className={`rounded-lg p-2 ${locked[r.key] ? "bg-ink text-paper" : "text-ink-muted hover:bg-paper-sunk"}`}>
                  {locked[r.key] ? <Lock size={16} /> : <Unlock size={16} />}
                </button>
                <button onClick={() => step(r.key, 1)} disabled={!list.length || hidden || spinning} aria-label={`Next ${r.label}`} className="rounded-lg p-2 text-ink-soft hover:bg-paper-sunk disabled:opacity-30">
                  <ChevronRight size={22} />
                </button>
              </div>
            );
          })}

        </div>
          <div className="order-2 grid grid-cols-2 gap-3 md:order-none md:col-start-1 md:row-start-2">
            <button onClick={() => spin(false)} disabled={spinning} className="flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3 font-medium text-paper hover:bg-ink-soft disabled:opacity-60">
              <Shuffle size={17} className={spinning ? "animate-spin" : ""} /> Spin the rack
            </button>
            <button onClick={() => spin(true)} disabled={spinning} className="flex items-center justify-center gap-2 rounded-xl bg-rose px-4 py-3 font-medium text-white hover:bg-rose-deep disabled:opacity-60">
              <Sparkles size={17} /> Find a match
            </button>
          </div>

        {/* The closet computer */}
        <div className="order-1 h-fit rounded-xl2 border-4 border-ink-soft bg-ink p-1.5 shadow-card md:order-none md:col-start-2 md:row-span-2 md:row-start-1 md:sticky md:top-4">
          <div className="rounded-lg bg-[#1A1320] p-4 font-mono text-[12.5px] leading-relaxed text-[#F8E6EA]">
            <div className="mb-3 flex items-center justify-between text-[11px] tracking-widest text-[#C9667F]">
              <span>CLOSET.COMPUTER</span><span className={spinning ? "animate-pulse" : ""}>{spinning ? "● SCANNING" : "● READY"}</span>
            </div>

            {spinning ? (
              <div className="py-10 text-center tracking-widest animate-pulse">ROTATING RACK…</div>
            ) : verdict ? (
              <>
                <div className={`mb-3 rounded border-2 py-3 text-center text-2xl font-bold tracking-[0.3em] ${verdict.match ? "border-[#8FBF94] text-[#8FBF94]" : "border-[#E07A6A] text-[#E07A6A]"}`}>
                  {verdict.match ? "MATCH!" : "CLASH!"}
                </div>
                <div className="mb-2 flex items-center gap-2">
                  <span>SCORE</span>
                  <div className="h-2 flex-1 overflow-hidden rounded bg-white/10">
                    <div className={`h-full ${verdict.match ? "bg-[#8FBF94]" : "bg-[#E07A6A]"}`} style={{ width: `${verdict.score}%` }} />
                  </div>
                  <span>{verdict.score}</span>
                </div>
                {verdict.lines.map((l) => <div key={l} className="break-words">{l}</div>)}
              </>
            ) : (
              <div className="py-8 text-center tracking-widest">PICK A FEW PIECES…</div>
            )}
          </div>

          {verdict && !spinning && (
            <div className="p-2">
              {logged ? (
                <div className="flex items-center justify-center gap-1.5 py-2 text-sm text-[#8FBF94]"><Check size={15} /> Logged as worn today</div>
              ) : (
                <button onClick={wear} className={`${btnGhost} w-full border-white/20 text-paper hover:bg-white/10`}><Check size={15} /> I&rsquo;ll wear this</button>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
