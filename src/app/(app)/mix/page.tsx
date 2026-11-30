"use client";
import "@fontsource/pixelify-sans/500.css";
import "@fontsource/pixelify-sans/700.css";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import ClothingPhoto from "@/components/ClothingPhoto";
import type { ClosetItem } from "@/types";
import { Shuffle, Check, Loader2, Lock, Unlock, Sparkles, Heart, Shirt, Footprints, Layers, Ban } from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Retro closet-computer look                                         */
/* ------------------------------------------------------------------ */

const PIXEL = { fontFamily: '"Pixelify Sans", ui-monospace, monospace', fontVariantLigatures: "none" as const };
const C = {
  ink: "#3B2350",       // window outline + text
  title: "#7D4FB0",     // title bar
  titleDark: "#5E3590",
  body: "#E6CEF2",      // window body (lavender)
  panel: "#C9A6E3",     // inner panels
  well: "#F3E6FA",      // light wells
  pink: "#F27BC0",
  pinkDark: "#D9529F",
};

// Pink leopard print, drawn as a repeating SVG (no image files needed).
const LEOPARD = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'><rect width='120' height='120' fill='#F9BEDD'/><ellipse cx='18' cy='20' rx='7.9' ry='6.2' fill='#EE8EC1' transform='rotate(-21 18 20)'/><ellipse cx='10.3' cy='14.3' rx='5.6' ry='2.5' fill='#9C3A73' transform='rotate(312 10.3 14.3)'/><ellipse cx='24.8' cy='13.6' rx='5.5' ry='2.2' fill='#9C3A73' transform='rotate(401 24.8 13.6)'/><ellipse cx='24.3' cy='26.8' rx='4.6' ry='2.3' fill='#9C3A73' transform='rotate(502 24.3 26.8)'/><ellipse cx='9.9' cy='25.3' rx='6.2' ry='2.3' fill='#9C3A73' transform='rotate(592 9.9 25.3)'/><ellipse cx='62' cy='14' rx='7.7' ry='6.0' fill='#EE8EC1' transform='rotate(10 62 14)'/><ellipse cx='71.6' cy='11.6' rx='5.3' ry='3.0' fill='#9C3A73' transform='rotate(433 71.6 11.6)'/><ellipse cx='67.4' cy='21.0' rx='6.2' ry='2.4' fill='#9C3A73' transform='rotate(508 67.4 21.0)'/><ellipse cx='53.2' cy='18.1' rx='4.7' ry='2.4' fill='#9C3A73' transform='rotate(601 53.2 18.1)'/><ellipse cx='60.4' cy='5.8' rx='4.9' ry='2.7' fill='#9C3A73' transform='rotate(711 60.4 5.8)'/><ellipse cx='104' cy='26' rx='8.6' ry='6.7' fill='#EE8EC1' transform='rotate(-7 104 26)'/><ellipse cx='92.9' cy='25.3' rx='4.6' ry='2.4' fill='#9C3A73' transform='rotate(274 92.9 25.3)'/><ellipse cx='112.8' cy='20.4' rx='5.4' ry='2.5' fill='#9C3A73' transform='rotate(413 112.8 20.4)'/><ellipse cx='106.0' cy='35.0' rx='5.4' ry='2.4' fill='#9C3A73' transform='rotate(530 106.0 35.0)'/><ellipse cx='38' cy='58' rx='9.0' ry='7.0' fill='#EE8EC1' transform='rotate(14 38 58)'/><ellipse cx='48.5' cy='61.8' rx='5.5' ry='2.5' fill='#9C3A73' transform='rotate(113 48.5 61.8)'/><ellipse cx='28.3' cy='63.0' rx='5.7' ry='2.3' fill='#9C3A73' transform='rotate(238 28.3 63.0)'/><ellipse cx='38.0' cy='48.5' rx='4.8' ry='2.5' fill='#9C3A73' transform='rotate(360 38.0 48.5)'/><ellipse cx='84' cy='54' rx='9.3' ry='7.2' fill='#EE8EC1' transform='rotate(-4 84 54)'/><ellipse cx='94.6' cy='49.7' rx='5.6' ry='2.8' fill='#9C3A73' transform='rotate(424 94.6 49.7)'/><ellipse cx='78.8' cy='62.8' rx='5.2' ry='2.5' fill='#9C3A73' transform='rotate(566 78.8 62.8)'/><ellipse cx='75.8' cy='46.9' rx='6.1' ry='2.3' fill='#9C3A73' transform='rotate(676 75.8 46.9)'/><ellipse cx='14' cy='96' rx='7.4' ry='5.8' fill='#EE8EC1' transform='rotate(-13 14 96)'/><ellipse cx='8.8' cy='89.2' rx='6.0' ry='2.4' fill='#9C3A73' transform='rotate(328 8.8 89.2)'/><ellipse cx='23.3' cy='93.7' rx='5.9' ry='2.6' fill='#9C3A73' transform='rotate(433 23.3 93.7)'/><ellipse cx='16.1' cy='103.9' rx='6.3' ry='2.5' fill='#9C3A73' transform='rotate(527 16.1 103.9)'/><ellipse cx='4.3' cy='96.8' rx='5.2' ry='2.7' fill='#9C3A73' transform='rotate(624 4.3 96.8)'/><ellipse cx='58' cy='96' rx='8.3' ry='6.5' fill='#EE8EC1' transform='rotate(-17 58 96)'/><ellipse cx='66.3' cy='101.6' rx='5.3' ry='2.9' fill='#9C3A73' transform='rotate(129 66.3 101.6)'/><ellipse cx='52.0' cy='103.4' rx='5.4' ry='2.6' fill='#9C3A73' transform='rotate(214 52.0 103.4)'/><ellipse cx='52.3' cy='88.5' rx='6.1' ry='2.9' fill='#9C3A73' transform='rotate(328 52.3 88.5)'/><ellipse cx='64.9' cy='89.2' rx='5.3' ry='2.5' fill='#9C3A73' transform='rotate(400 64.9 89.2)'/><ellipse cx='102' cy='92' rx='9.2' ry='7.1' fill='#EE8EC1' transform='rotate(-16 102 92)'/><ellipse cx='113.0' cy='95.2' rx='5.8' ry='2.2' fill='#9C3A73' transform='rotate(109 113.0 95.2)'/><ellipse cx='91.0' cy='95.3' rx='4.9' ry='2.4' fill='#9C3A73' transform='rotate(250 91.0 95.3)'/><ellipse cx='99.8' cy='82.5' rx='5.6' ry='2.7' fill='#9C3A73' transform='rotate(349 99.8 82.5)'/><circle cx='40' cy='32' r='2.1' fill='#9C3A73'/><circle cx='86' cy='80' r='1.9' fill='#9C3A73'/><circle cx='112' cy='58' r='2.7' fill='#9C3A73'/><circle cx='30' cy='78' r='2.8' fill='#9C3A73'/><circle cx='76' cy='112' r='2.5' fill='#9C3A73'/><circle cx='6' cy='58' r='2.5' fill='#9C3A73'/><circle cx='50' cy='4' r='2.3' fill='#9C3A73'/></svg>`)}")`;

// Chunky "3-D" button bevel, like an old operating system.
const bevel = (bg: string) => ({
  background: bg,
  border: `3px solid ${C.ink}`,
  boxShadow: "inset 3px 3px 0 rgba(255,255,255,.55), inset -3px -3px 0 rgba(59,35,80,.22), 3px 3px 0 rgba(59,35,80,.35)",
});

/* ------------------------------------------------------------------ */
/*  Rows of the rack                                                   */
/* ------------------------------------------------------------------ */

type ReelKey = "top" | "bottom" | "shoes" | "layer";
const REELS: { key: ReelKey; label: string; cats: string[]; optional?: boolean; icon: typeof Shirt }[] = [
  { key: "top", label: "Tops", cats: ["Tops", "Sweaters", "Dresses", "Jumpsuits", "Activewear", "Loungewear"], icon: Shirt },
  { key: "bottom", label: "Bottoms", cats: ["Bottoms"], icon: Shirt },
  { key: "shoes", label: "Shoes", cats: ["Shoes"], icon: Footprints },
  { key: "layer", label: "Layers", cats: ["Outerwear"], optional: true, icon: Layers },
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

type Verdict = { score: number; match: boolean; lines: { ok: boolean; text: string }[] };

function judge(pieces: ClosetItem[]): Verdict {
  const lines: Verdict["lines"] = [];
  let score = 100;

  const loud = Array.from(new Set(pieces.map(mainColor).filter((c) => c && !isNeutral(c))));
  if (loud.length <= 1) lines.push({ ok: true, text: loud.length ? `${loud[0]} pops on neutrals` : "Clean neutrals" });
  else if (loud.length === 2) { score -= 15; lines.push({ ok: true, text: `Bold: ${loud.join(" + ")}` }); }
  else { score -= 35; lines.push({ ok: false, text: "Too many colors" }); }

  const pats = pieces.filter(patterned);
  if (pats.length >= 2) { score -= 30; lines.push({ ok: false, text: "Patterns competing" }); }
  else lines.push({ ok: true, text: pats.length ? `One ${pats[0].pattern!.toLowerCase()} statement` : "All solids" });

  const f = pieces.map((p) => p.formality).filter((n): n is number => !!n);
  const spread = f.length ? Math.max(...f) - Math.min(...f) : 0;
  if (spread >= 3) { score -= 35; lines.push({ ok: false, text: "Too dressy + too casual" }); }
  else if (spread === 2) { score -= 12; lines.push({ ok: true, text: "High-low mix" }); }
  else lines.push({ ok: true, text: "Same dressiness" });

  const seasons = pieces.map((p) => p.seasons).filter((s) => s?.length);
  const shared = seasons.length ? seasons.reduce((a, b) => a.filter((x) => b.includes(x))) : [];
  if (seasons.length >= 2 && shared.length === 0) { score -= 20; lines.push({ ok: false, text: "Mixed seasons" }); }
  else if (shared.length) lines.push({ ok: true, text: `Good for ${shared.join("/")}` });

  score = Math.max(0, Math.min(100, score));
  return { score, match: score >= 70, lines };
}

/* ------------------------------------------------------------------ */
/*  The closet computer monitor                                        */
/* ------------------------------------------------------------------ */

function season(): string {
  const m = new Date().getMonth();
  return m <= 1 || m === 11 ? "WINTER" : m <= 4 ? "SPRING" : m <= 7 ? "SUMMER" : "FALL";
}

// Old-VCR style buttons: ◀◀ back · ▶ shuffle this row · ▶▶ forward
function VcrButtons({ onBack, onPlay, onNext, disabled, label }: { onBack: () => void; onPlay: () => void; onNext: () => void; disabled: boolean; label: string }) {
  const b = "grid h-8 flex-1 place-items-center rounded-[3px] text-[13px] font-bold leading-none disabled:opacity-40";
  const style = { background: "linear-gradient(#E9E6F4, #B8B2D6)", border: "2px solid #241A3A", color: "#241A3A", boxShadow: "inset 1px 1px 0 #fff" };
  return (
    <div className="mt-1 flex gap-1">
      <button className={b} style={style} onClick={onBack} disabled={disabled} aria-label={`Previous ${label}`}>◀◀</button>
      <button className={b} style={{ ...style, background: "linear-gradient(#FFC2E2, #F27BC0)" }} onClick={onPlay} disabled={disabled} aria-label={`Shuffle ${label}`}>▶</button>
      <button className={b} style={style} onClick={onNext} disabled={disabled} aria-label={`Next ${label}`}>▶▶</button>
    </div>
  );
}

function ScreenTile({ item, empty, flicker, onClick }: { item: ClosetItem | null; empty: string; flicker: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className="block aspect-[4/3] w-full overflow-hidden rounded-[3px]"
      style={{ background: "linear-gradient(#F3EEFB, #D8CDEF)", border: "2px solid #241A3A" }}>
      {item?.image_path
        ? <ClothingPhoto path={item.image_path} alt={item.title} backdrop="none" className={`transition ${flicker ? "blur-[2px]" : ""}`} />
        : <span className="grid h-full place-items-center px-2 text-center text-xs text-[#5B4E78]" style={PIXEL}>{empty}</span>}
    </button>
  );
}


export default function MixPage() {
  const supabase = createClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [byReel, setByReel] = useState<Record<ReelKey, ClosetItem[]>>({ top: [], bottom: [], shoes: [], layer: [] });
  const [idx, setIdx] = useState<Record<ReelKey, number>>({ top: 0, bottom: 0, shoes: 0, layer: -1 });
  const [locked, setLocked] = useState<Record<ReelKey, boolean>>({ top: false, bottom: false, shoes: false, layer: false });
  const [tab, setTab] = useState<ReelKey>("top");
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
  const layer = current("layer");
  const outfit = [layer, top, onePiece ? null : current("bottom"), current("shoes")].filter(Boolean) as ClosetItem[];
  const verdict = outfit.length >= 2 ? judge(outfit) : null;
  const hearts = verdict ? Math.round(verdict.score / 20) : 0;

  // Monitor controls
  const [extra, setExtra] = useState<"shoes" | "layer">("shoes");
  function step(k: ReelKey, dir: 1 | -1) {
    const n = byReel[k].length;
    if (!n || spinning) return;
    const optional = REELS.find((r) => r.key === k)!.optional;
    const min = optional ? -1 : 0;
    setLogged(false);
    setIdx((s) => {
      let next = s[k] + dir;
      if (next > n - 1) next = min;
      if (next < min) next = n - 1;
      return { ...s, [k]: next };
    });
    setTab(k);
  }
  function shuffleRow(k: ReelKey) {
    const n = byReel[k].length;
    if (!n || spinning) return;
    setLogged(false);
    let ticks = 0;
    const t = setInterval(() => {
      setIdx((s) => ({ ...s, [k]: Math.floor(Math.random() * n) }));
      if (++ticks >= 8) clearInterval(t);
    }, 70);
    setTab(k);
  }

  function choose(k: ReelKey, i: number) {
    if (spinning) return;
    setLogged(false);
    setIdx((s) => ({ ...s, [k]: i }));
  }

  function spin(untilMatch = false) {
    if (spinning) return;
    setSpinning(true); setLogged(false);
    timers.current.forEach(clearInterval);
    timers.current = [];

    const keys = REELS.map((r) => r.key).filter((k) => !locked[k] && byReel[k].length);
    const pick = (k: ReelKey) => {
      const optional = REELS.find((r) => r.key === k)!.optional;
      return optional && Math.random() < 0.35 ? -1 : Math.floor(Math.random() * byReel[k].length);
    };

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

    keys.forEach((k, i) => {
      const t = setInterval(() => {
        setIdx((s) => ({ ...s, [k]: Math.floor(Math.random() * byReel[k].length) }));
      }, 70);
      timers.current.push(t);
      setTimeout(() => {
        clearInterval(t);
        setIdx((s) => ({ ...s, [k]: final[k] }));
        if (i === keys.length - 1) setSpinning(false);
      }, 700 + i * 300);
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

  const missing = REELS.filter((r) => !r.optional && !byReel[r.key].length).map((r) => r.label.toLowerCase());
  const list = byReel[tab];
  const tabReel = REELS.find((r) => r.key === tab)!;
  const flick = (k: ReelKey) => spinning && !locked[k];

  return (
    <div className="-mx-4 -mt-4 rounded-none p-3 sm:p-5 md:mx-0 md:mt-0 md:rounded-2xl" style={{ backgroundImage: LEOPARD, backgroundSize: "120px 120px" }}>
      {/* ---------- the window ---------- */}
      <div className="overflow-hidden rounded-xl" style={{ background: C.body, border: `4px solid ${C.ink}`, boxShadow: "6px 6px 0 rgba(59,35,80,.35)" }}>
        {/* title bar */}
        <div className="flex items-center gap-2 px-3 py-2" style={{ background: `linear-gradient(${C.title}, ${C.titleDark})`, borderBottom: `4px solid ${C.ink}` }}>
          <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
            <path d="M13.8 10.2a2.2 2.2 0 1 1 2.2 2.2v2.1M16 14.5 5.5 22h21L16 14.5Z" fill="none" stroke="#FFC6E6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="flex-1 truncate text-xl font-bold text-white sm:text-2xl" style={{ ...PIXEL, textShadow: `2px 2px 0 ${C.ink}` }}>
            MyCloset <span className="hidden text-base font-medium opacity-80 sm:inline">— Mix &amp; Match{spinning ? " · spinning…" : ""}</span>
          </span>
          {["_", "□", "×"].map((g) => (
            <span key={g} aria-hidden className="grid h-7 w-7 place-items-center rounded text-sm font-bold" style={{ ...bevel(C.well), ...PIXEL, color: C.ink, borderWidth: 2 }}>{g}</span>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center gap-2 p-8" style={{ ...PIXEL, color: C.ink }}><Loader2 className="animate-spin" size={18} /> Loading closet…</div>
        ) : (
          <div className="flex flex-col gap-3 p-3 sm:p-4 md:grid md:grid-cols-[minmax(0,340px)_1fr] md:grid-rows-[1fr_auto] md:gap-4">
            {/* ---------- the outfit (paper-doll) ---------- */}
            <div className="order-1 rounded-xl p-3 md:order-none md:col-start-1 md:row-span-2 md:row-start-1" style={{ background: C.panel, border: `3px solid ${C.ink}` }}>
              {/* ---- the monitor ---- */}
              <div className="rounded-[26px] p-3 pb-2" style={{ background: "linear-gradient(#F1EBDD, #D9D0BC)", boxShadow: "inset 0 2px 0 #fff, inset 0 -3px 0 rgba(0,0,0,.12), 0 4px 0 rgba(59,35,80,.25)", border: `3px solid ${C.ink}` }}>
                <div className="relative overflow-hidden rounded-[16px] p-1.5" style={{ background: "#16112A", boxShadow: "inset 0 0 18px rgba(0,0,0,.8)" }}>
                  <div className="grid grid-cols-[13%_1fr_13%] overflow-hidden rounded-[11px]" style={{ background: "#C9B8E8" }}>
                    <div aria-hidden style={{ backgroundImage: LEOPARD, backgroundSize: "60px 60px" }} />
                    <div className="space-y-2 px-2 py-2" style={{ background: "#CFC3EC" }}>
                      <div className="rounded-[3px] py-1 text-center text-[13px] font-bold tracking-[0.2em] text-white" style={{ ...PIXEL, background: "#3B2A7A", border: "2px solid #241A3A" }}>
                        ★ {season()} PICKS ★
                      </div>

                      <div>
                        <ScreenTile item={top} empty="No tops yet" flicker={flick("top")} onClick={() => setTab("top")} />
                        <VcrButtons label="top" disabled={!byReel.top.length} onBack={() => step("top", -1)} onPlay={() => shuffleRow("top")} onNext={() => step("top", 1)} />
                      </div>

                      <div className={onePiece ? "opacity-40" : ""}>
                        <ScreenTile item={onePiece ? null : current("bottom")} empty={onePiece ? "One-piece — no bottom needed" : "No bottoms yet"} flicker={flick("bottom")} onClick={() => setTab("bottom")} />
                        <VcrButtons label="bottom" disabled={onePiece || !byReel.bottom.length} onBack={() => step("bottom", -1)} onPlay={() => shuffleRow("bottom")} onNext={() => step("bottom", 1)} />
                      </div>

                      <div>
                        <ScreenTile item={current(extra)} empty={extra === "layer" ? "No layer" : "No shoes yet"} flicker={flick(extra)} onClick={() => setTab(extra)} />
                        <VcrButtons label={extra === "layer" ? "layer" : "shoes"} disabled={!byReel[extra].length} onBack={() => step(extra, -1)} onPlay={() => shuffleRow(extra)} onNext={() => step(extra, 1)} />
                      </div>
                    </div>
                    <div aria-hidden style={{ backgroundImage: LEOPARD, backgroundSize: "60px 60px", backgroundPosition: "30px 20px" }} />
                  </div>

                  {/* bottom menu bar */}
                  <div className="mt-1.5 flex items-stretch gap-1 rounded-[6px] p-1" style={{ background: "#2A1F4A" }}>
                    <button onClick={() => spin(false)} disabled={spinning}
                      className="rounded-[3px] px-3 py-1.5 text-sm font-bold tracking-wider text-white disabled:opacity-60"
                      style={{ ...PIXEL, background: "linear-gradient(#7B6CFF, #4A38D6)", border: "2px solid #0E0A20", boxShadow: "inset 1px 1px 0 rgba(255,255,255,.5)" }}>
                      {spinning ? "BROWSING…" : "BROWSE"}
                    </button>
                    {([["shoes", "SHOES"], ["layer", "LAYERS"]] as const).map(([k, l]) => (
                      <button key={k} onClick={() => { setExtra(k); setTab(k); }}
                        className="flex-1 rounded-[3px] px-1 text-[12px] font-bold tracking-wider"
                        style={{ ...PIXEL, color: extra === k ? "#16112A" : "#E9E2FF", background: extra === k ? "#FFC2E2" : "transparent", border: `2px solid ${extra === k ? "#0E0A20" : "transparent"}` }}>
                        {l}
                      </button>
                    ))}
                  </div>

                  {/* screen glass: scanlines + glare */}
                  <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[16px]"
                    style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,.045) 0 1px, transparent 1px 3px), radial-gradient(120% 80% at 30% 10%, rgba(255,255,255,.18), transparent 55%)" }} />
                </div>
                {/* monitor chin */}
                <div className="mt-1.5 flex items-center justify-between px-2">
                  <span className="text-[11px] font-bold tracking-widest text-[#6B6150]" style={PIXEL}>MYCLOSET 95</span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: spinning ? "#F2C14E" : "#5BD67A", boxShadow: `0 0 6px ${spinning ? "#F2C14E" : "#5BD67A"}` }} />
                    <span className="h-3 w-6 rounded-sm" style={{ background: "#CFC6B2", boxShadow: "inset 0 1px 1px rgba(0,0,0,.2)" }} />
                  </span>
                </div>
              </div>

              {/* verdict */}
              <div className="mt-3 rounded-lg p-3 text-center" style={{ background: C.well, border: `3px solid ${C.ink}` }}>
                {spinning ? (
                  <div className="animate-pulse py-2 text-2xl font-bold" style={{ ...PIXEL, color: C.title }}>Rotating rack…</div>
                ) : verdict ? (
                  <>
                    <div className="text-3xl font-bold tracking-wide" style={{ ...PIXEL, color: verdict.match ? "#3E8E57" : "#D0433A" }}>
                      {verdict.match ? "MATCH!" : "CLASH!"}
                    </div>
                    <div className="my-1 flex justify-center gap-1" aria-label={`Score ${verdict.score} of 100`}>
                      {[0, 1, 2, 3, 4].map((h) => (
                        <Heart key={h} size={20} strokeWidth={2.5} color={C.ink} fill={h < hearts ? C.pink : "transparent"} />
                      ))}
                    </div>
                    <ul className="mt-1 space-y-0.5 text-left text-[13px]" style={{ color: C.ink }}>
                      {verdict.lines.map((l) => (
                        <li key={l.text} className="flex gap-1.5"><span style={{ color: l.ok ? "#3E8E57" : "#D0433A" }}>{l.ok ? "✓" : "✗"}</span><span className="first-letter:uppercase">{l.text}</span></li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <div className="py-2 text-lg" style={{ ...PIXEL, color: C.ink }}>Pick a few pieces!</div>
                )}
              </div>
            </div>

            {/* ---------- the picker ---------- */}
            <div className="order-3 flex min-w-0 flex-col md:order-none md:col-start-2 md:row-start-1">
              <h1 className="mb-3 text-center text-3xl font-bold sm:text-4xl" style={{ ...PIXEL, color: C.ink }}>Pick an Outfit!</h1>

              {missing.length > 0 && (
                <p className="mb-3 rounded-lg px-3 py-2 text-sm" style={{ background: C.well, border: `2px solid ${C.ink}`, color: C.ink }}>
                  Add some {missing.join(", ")} to fill the rack — <Link href="/add" className="font-semibold underline underline-offset-2">add to closet</Link>.
                </p>
              )}

              {/* category tabs */}
              <div className="mb-2 grid grid-cols-4 gap-1.5">
                {REELS.map((r) => {
                  const on = tab === r.key;
                  return (
                    <button key={r.key} onClick={() => setTab(r.key)} className="relative rounded-lg px-1 py-2 text-sm font-medium sm:text-base"
                      style={{ ...bevel(on ? C.pink : C.well), ...PIXEL, color: C.ink }}>
                      {r.label}
                      {locked[r.key] && <Lock size={12} className="absolute right-1 top-1" />}
                    </button>
                  );
                })}
              </div>

              {/* grid of choices */}
              <div className="flex-1 rounded-xl p-2" style={{ background: C.well, border: `3px solid ${C.ink}` }}>
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-sm" style={{ ...PIXEL, color: C.ink }}>{list.length} {tabReel.label.toLowerCase()}</span>
                  <button onClick={() => setLocked((l) => ({ ...l, [tab]: !l[tab] }))}
                    className="flex items-center gap-1 rounded-md px-2 py-1 text-sm"
                    style={{ ...bevel(locked[tab] ? C.pink : "#fff"), ...PIXEL, color: C.ink, borderWidth: 2 }}>
                    {locked[tab] ? <Lock size={13} /> : <Unlock size={13} />} {locked[tab] ? "Locked" : "Lock for spins"}
                  </button>
                </div>
                <div className="grid max-h-[420px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                  {tabReel.optional && (
                    <button onClick={() => choose(tab, -1)} className="grid aspect-square place-items-center rounded-lg"
                      style={{ background: C.panel, border: `3px solid ${idx[tab] === -1 ? C.pinkDark : C.ink}`, boxShadow: idx[tab] === -1 ? `0 0 0 3px ${C.pink}` : undefined }}>
                      <span className="flex flex-col items-center gap-1 text-xs" style={{ ...PIXEL, color: C.ink }}><Ban size={20} /> None</span>
                    </button>
                  )}
                  {list.map((it, i) => {
                    const on = idx[tab] === i;
                    return (
                      <button key={it.id} onClick={() => choose(tab, i)} title={it.title}
                        className="aspect-square overflow-hidden rounded-lg"
                        style={{ background: C.panel, border: `3px solid ${on ? C.pinkDark : C.ink}`, boxShadow: on ? `0 0 0 3px ${C.pink}` : undefined }}>
                        <ClothingPhoto path={it.image_path} alt={it.title} backdrop="none" />
                      </button>
                    );
                  })}
                  {!list.length && (
                    <p className="col-span-full py-8 text-center text-sm" style={{ color: C.ink }}>
                      Nothing here yet — <Link href="/add" className="underline">add some</Link>.
                    </p>
                  )}
                </div>
              </div>

            </div>
              {/* big buttons */}
            <div className="order-2 grid grid-cols-2 gap-2 md:order-none md:col-start-2 md:row-start-2">
              <button onClick={() => spin(true)} disabled={spinning} className="flex items-center justify-center gap-1.5 rounded-xl px-2 py-3 text-base font-bold disabled:opacity-60 sm:text-lg"
                style={{ ...bevel(C.panel), ...PIXEL, color: C.ink }}>
                <Sparkles size={18} /> Match me
              </button>
              <button onClick={wear} disabled={!verdict || spinning || logged} className="flex items-center justify-center gap-1.5 rounded-xl px-2 py-3 text-base font-bold disabled:opacity-70 sm:text-lg"
                style={{ ...bevel(logged ? "#9FD8AE" : C.pink), ...PIXEL, color: C.ink }}>
                <Check size={18} /> {logged ? "Logged!" : "Wear This!"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
