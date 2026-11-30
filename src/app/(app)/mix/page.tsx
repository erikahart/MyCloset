"use client";
import "@fontsource/pixelify-sans/500.css";
import "@fontsource/pixelify-sans/700.css";
import { useEffect, useRef, useState, useId } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import ClothingPhoto from "@/components/ClothingPhoto";
import OutfitFigure from "@/components/OutfitFigure";
import type { ClosetItem } from "@/types";
import { Check, Loader2, Lock, Unlock, Sparkles, Heart, Ban } from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Retro closet-computer look                                         */
/* ------------------------------------------------------------------ */

const PIXEL = { fontFamily: '"Barlow Semi Condensed", "DM Sans", system-ui, sans-serif', fontWeight: 700 };
const SERIF = { fontFamily: 'Pacifico, "DM Serif Display", cursive' };
const BITS = { fontFamily: '"Pixelify Sans", ui-monospace, monospace', fontWeight: 600 };
const C = {
  ink: "#3B2A5E",       // dark purple outline + text
  title: "#7A5CC0",
  titleDark: "#5E45A0",
  body: "#DCCBF5",      // lavender
  panel: "#C9B2EE",
  well: "#F3ECFE",
  pink: "#E58BD0",
  pinkDark: "#B557A8",
};

// Tan leopard print, drawn as a repeating SVG (no image files needed).
const LEOPARD = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'><rect width='120' height='120' fill='#EDBE98'/><ellipse cx='18' cy='20' rx='7.9' ry='6.2' fill='#D2915F' transform='rotate(-21 18 20)'/><ellipse cx='10.3' cy='14.3' rx='5.6' ry='2.5' fill='#4A2A1E' transform='rotate(312 10.3 14.3)'/><ellipse cx='24.8' cy='13.6' rx='5.5' ry='2.2' fill='#4A2A1E' transform='rotate(401 24.8 13.6)'/><ellipse cx='24.3' cy='26.8' rx='4.6' ry='2.3' fill='#4A2A1E' transform='rotate(502 24.3 26.8)'/><ellipse cx='9.9' cy='25.3' rx='6.2' ry='2.3' fill='#4A2A1E' transform='rotate(592 9.9 25.3)'/><ellipse cx='62' cy='14' rx='7.7' ry='6.0' fill='#D2915F' transform='rotate(10 62 14)'/><ellipse cx='71.6' cy='11.6' rx='5.3' ry='3.0' fill='#4A2A1E' transform='rotate(433 71.6 11.6)'/><ellipse cx='67.4' cy='21.0' rx='6.2' ry='2.4' fill='#4A2A1E' transform='rotate(508 67.4 21.0)'/><ellipse cx='53.2' cy='18.1' rx='4.7' ry='2.4' fill='#4A2A1E' transform='rotate(601 53.2 18.1)'/><ellipse cx='60.4' cy='5.8' rx='4.9' ry='2.7' fill='#4A2A1E' transform='rotate(711 60.4 5.8)'/><ellipse cx='104' cy='26' rx='8.6' ry='6.7' fill='#D2915F' transform='rotate(-7 104 26)'/><ellipse cx='92.9' cy='25.3' rx='4.6' ry='2.4' fill='#4A2A1E' transform='rotate(274 92.9 25.3)'/><ellipse cx='112.8' cy='20.4' rx='5.4' ry='2.5' fill='#4A2A1E' transform='rotate(413 112.8 20.4)'/><ellipse cx='106.0' cy='35.0' rx='5.4' ry='2.4' fill='#4A2A1E' transform='rotate(530 106.0 35.0)'/><ellipse cx='38' cy='58' rx='9.0' ry='7.0' fill='#D2915F' transform='rotate(14 38 58)'/><ellipse cx='48.5' cy='61.8' rx='5.5' ry='2.5' fill='#4A2A1E' transform='rotate(113 48.5 61.8)'/><ellipse cx='28.3' cy='63.0' rx='5.7' ry='2.3' fill='#4A2A1E' transform='rotate(238 28.3 63.0)'/><ellipse cx='38.0' cy='48.5' rx='4.8' ry='2.5' fill='#4A2A1E' transform='rotate(360 38.0 48.5)'/><ellipse cx='84' cy='54' rx='9.3' ry='7.2' fill='#D2915F' transform='rotate(-4 84 54)'/><ellipse cx='94.6' cy='49.7' rx='5.6' ry='2.8' fill='#4A2A1E' transform='rotate(424 94.6 49.7)'/><ellipse cx='78.8' cy='62.8' rx='5.2' ry='2.5' fill='#4A2A1E' transform='rotate(566 78.8 62.8)'/><ellipse cx='75.8' cy='46.9' rx='6.1' ry='2.3' fill='#4A2A1E' transform='rotate(676 75.8 46.9)'/><ellipse cx='14' cy='96' rx='7.4' ry='5.8' fill='#D2915F' transform='rotate(-13 14 96)'/><ellipse cx='8.8' cy='89.2' rx='6.0' ry='2.4' fill='#4A2A1E' transform='rotate(328 8.8 89.2)'/><ellipse cx='23.3' cy='93.7' rx='5.9' ry='2.6' fill='#4A2A1E' transform='rotate(433 23.3 93.7)'/><ellipse cx='16.1' cy='103.9' rx='6.3' ry='2.5' fill='#4A2A1E' transform='rotate(527 16.1 103.9)'/><ellipse cx='4.3' cy='96.8' rx='5.2' ry='2.7' fill='#4A2A1E' transform='rotate(624 4.3 96.8)'/><ellipse cx='58' cy='96' rx='8.3' ry='6.5' fill='#D2915F' transform='rotate(-17 58 96)'/><ellipse cx='66.3' cy='101.6' rx='5.3' ry='2.9' fill='#4A2A1E' transform='rotate(129 66.3 101.6)'/><ellipse cx='52.0' cy='103.4' rx='5.4' ry='2.6' fill='#4A2A1E' transform='rotate(214 52.0 103.4)'/><ellipse cx='52.3' cy='88.5' rx='6.1' ry='2.9' fill='#4A2A1E' transform='rotate(328 52.3 88.5)'/><ellipse cx='64.9' cy='89.2' rx='5.3' ry='2.5' fill='#4A2A1E' transform='rotate(400 64.9 89.2)'/><ellipse cx='102' cy='92' rx='9.2' ry='7.1' fill='#D2915F' transform='rotate(-16 102 92)'/><ellipse cx='113.0' cy='95.2' rx='5.8' ry='2.2' fill='#4A2A1E' transform='rotate(109 113.0 95.2)'/><ellipse cx='91.0' cy='95.3' rx='4.9' ry='2.4' fill='#4A2A1E' transform='rotate(250 91.0 95.3)'/><ellipse cx='99.8' cy='82.5' rx='5.6' ry='2.7' fill='#4A2A1E' transform='rotate(349 99.8 82.5)'/><circle cx='40' cy='32' r='2.1' fill='#4A2A1E'/><circle cx='86' cy='80' r='1.9' fill='#4A2A1E'/><circle cx='112' cy='58' r='2.7' fill='#4A2A1E'/><circle cx='30' cy='78' r='2.8' fill='#4A2A1E'/><circle cx='76' cy='112' r='2.5' fill='#4A2A1E'/><circle cx='6' cy='58' r='2.5' fill='#4A2A1E'/><circle cx='50' cy='4' r='2.3' fill='#4A2A1E'/></svg>`)}")`;

// Yellow check (plaid), drawn as a repeating SVG.
const CHECK = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 36 36'><rect width='36' height='36' fill='#F5C842'/><rect y='12' width='36' height='8' fill='#E0A92A' opacity='.75'/><rect x='12' width='8' height='36' fill='#E0A92A' opacity='.75'/><rect y='15' width='36' height='2' fill='#2B2A4A' opacity='.85'/><rect x='15' width='2' height='36' fill='#2B2A4A' opacity='.85'/><rect y='4' width='36' height='1' fill='#FFFFFF' opacity='.8'/><rect x='4' width='1' height='36' fill='#FFFFFF' opacity='.8'/><rect y='28' width='36' height='1.4' fill='#B5442E' opacity='.7'/><rect x='28' width='1.4' height='36' fill='#B5442E' opacity='.7'/></svg>`)}")`;

// Soft, rounded button.
const bevel = (bg: string) => ({
  background: bg,
  border: `2px solid ${C.ink}`,
  borderRadius: 999,
  boxShadow: "inset 0 2px 0 rgba(255,255,255,.6), 0 3px 0 rgba(59,42,94,.35)",
});

/* ------------------------------------------------------------------ */
/*  Rows of the rack                                                   */
/* ------------------------------------------------------------------ */

type ReelKey = "top" | "bottom" | "layer" | "shoes" | "acc";
const REELS: { key: ReelKey; label: string; cats: string[]; optional?: boolean }[] = [
  { key: "top", label: "Tops", cats: ["Tops", "Sweaters", "Dresses", "Jumpsuits", "Activewear", "Loungewear"] },
  { key: "bottom", label: "Bottoms", cats: ["Bottoms"] },
  { key: "layer", label: "Outerwear", cats: ["Outerwear"], optional: true },
  { key: "shoes", label: "Shoes", cats: ["Shoes"] },
  { key: "acc", label: "Accessories", cats: ["Bags", "Accessories", "Jewelry"], optional: true },
];
const EMPTY = { top: [], bottom: [], layer: [], shoes: [], acc: [] } as Record<ReelKey, ClosetItem[]>;

// Simple line icons for the category buttons (drawn for this app).
function CatIcon({ k, size = 30 }: { k: ReelKey; size?: number }) {
  const p = { fill: "#C58BE8", stroke: "#3B2A5E", strokeWidth: 1.8, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const line = { ...p, fill: "none" };
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>
      {k === "top" && <><path {...p} d="M11 5h3c.5 2 1.2 3 2 3s1.5-1 2-3h3l5 4-2.5 4.5L21 12v15H11V12l-2.5 1.5L6 9z" /><path {...line} d="M11 18h10" /></>}
      {k === "bottom" && <><path {...p} d="M9 6h14l4 20H5z" /><path {...line} d="M9 10h14M13 10l-1.5 16M19 10l1.5 16" /></>}
      {k === "layer" && <><path {...p} d="M11 4l5 5 5-5 6 3v20h-6V15l-5 4-5-4v12H5V7z" /><path {...line} d="M16 9v18M8 12v5M24 12v5" /><circle cx="16" cy="22" r="1" fill="#3B2A5E" /></>}
      {k === "shoes" && <><path {...p} d="M4 23v-8c0-1.5 1-2 2-1.5 2 1 4 1.2 6-1l2-1.5c3 3.5 7 5 11 5.5 2.5.3 3.5 1.8 3.5 3.5V23z" /><path {...line} d="M4 23h24.5M14 12l1.5 2.5M11.5 14l1.5 2.5" /></>}
      {k === "acc" && <><path {...line} d="M11.5 12c0-4 2-6.5 4.5-6.5S20.5 8 20.5 12" /><path {...p} d="M6 12h20l-1.5 15h-17z" /><rect x="14" y="16" width="4" height="3" rx="0.6" fill="#F3ECFE" stroke="#3B2A5E" strokeWidth="1.4" /></>}
    </svg>
  );
}
// A yellow check blazer and pleated skirt on a hanger (drawn for this app).
function CheckOutfit({ size = 40 }: { size?: number }) {
  const pid = "ck" + useId().replace(/:/g, "");
  const o = { stroke: "#3B2A5E", strokeWidth: 1.6, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return (
    <svg viewBox="0 0 60 92" width={size * 0.65} height={size} aria-hidden>
      <defs>
        <pattern id={pid} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="#F5C842" />
          <rect y="3" width="8" height="2" fill="#E0A92A" /><rect x="3" width="2" height="8" fill="#E0A92A" />
          <rect y="3.7" width="8" height=".6" fill="#2B2A4A" /><rect x="3.7" width=".6" height="8" fill="#2B2A4A" />
          <rect y="7" width="8" height=".4" fill="#fff" /><rect x="7" width=".4" height="8" fill="#fff" />
        </pattern>
      </defs>
      <path {...o} fill="none" d="M27.5 9a2.5 2.5 0 1 1 2.5 2.5V14M30 14 12 21h36z" />
      <path {...o} fill={`url(#${pid})`} d="M21 18l9 4 9-4 10 5 1 25-6 1-1-14v18H17V35l-1 14-6-1 1-25z" />
      <path {...o} fill="#F3ECFE" d="M26 21l4 15 4-15-4 1.5z" />
      <path {...o} fill="none" d="M21 18l5 3 4 15M39 18l-5 3-4 15" />
      <circle cx="30" cy="42" r="1.1" fill="#3B2A5E" /><circle cx="30" cy="47" r="1.1" fill="#3B2A5E" />
      <path {...o} fill={`url(#${pid})`} d="M18 58h24l7 26H11z" />
      <path {...o} fill="none" d="M18 58h24M22 58l-3 26M26 58l-1.5 26M30 58v26M34 58l1.5 26M38 58l3 26" />
    </svg>
  );
}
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

export default function MixPage() {
  const supabase = createClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [byReel, setByReel] = useState<Record<ReelKey, ClosetItem[]>>(EMPTY);
  const [idx, setIdx] = useState<Record<ReelKey, number>>({ top: 0, bottom: 0, layer: -1, shoes: 0, acc: -1 });
  const [locked, setLocked] = useState<Record<ReelKey, boolean>>({ top: false, bottom: false, layer: false, shoes: false, acc: false });
  const [saved, setSaved] = useState<{ id: string; item_ids: string[] }[]>([]);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [tab, setTab] = useState<ReelKey>("top");
  const [view, setView] = useState<"look" | "piece">("look");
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
      const r = { top: [], bottom: [], layer: [], shoes: [], acc: [] } as Record<ReelKey, ClosetItem[]>;
      for (const reel of REELS) r[reel.key] = items.filter((i) => reel.cats.includes(i.category));
      setByReel(r);
      setLoading(false);
      const { data: looks } = await supabase.from("saved_looks").select("id,item_ids").order("created_at", { ascending: false }).limit(12);
      setSaved((looks ?? []) as { id: string; item_ids: string[] }[]);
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
  const shown = current(tab);
  const acc = current("acc");
  const look = { layer, top, bottom: onePiece ? null : current("bottom"), shoes: current("shoes"), acc };

  function stepCategory(dir: 1 | -1) {
    const i = REELS.findIndex((r) => r.key === tab);
    setTab(REELS[(i + dir + REELS.length) % REELS.length].key);
  }

  async function saveLook() {
    if (!userId) return;
    const ids = Object.values(look).filter(Boolean).map((i) => (i as ClosetItem).id);
    if (ids.length < 2) { setSaveMsg("Pick at least two pieces first."); return; }
    const { data, error } = await supabase.from("saved_looks").insert({ user_id: userId, item_ids: ids }).select("id,item_ids").single();
    if (error) { setSaveMsg(/saved_looks/.test(error.message) ? "Run saved-looks.sql in Supabase to turn on saved looks." : error.message); return; }
    setSaved((s) => [data as { id: string; item_ids: string[] }, ...s].slice(0, 12));
    setSaveMsg("Look saved!");
    setTimeout(() => setSaveMsg(null), 2000);
  }

  function loadLook(ids: string[]) {
    if (spinning) return;
    const next = { ...idx, layer: -1, acc: -1 };
    for (const r of REELS) {
      const i = byReel[r.key].findIndex((it) => ids.includes(it.id));
      if (i >= 0) next[r.key] = i;
    }
    setIdx(next); setLogged(false);
  }

  async function deleteLook(id: string) {
    await supabase.from("saved_looks").delete().eq("id", id);
    setSaved((s) => s.filter((l) => l.id !== id));
  }

  const allItems = Object.values(byReel).flat();
  const byId = (id: string) => allItems.find((i) => i.id === id);

  const screenBtn = (on = false) => ({
    ...PIXEL,
    background: on ? "linear-gradient(#F6D8FF, #D7A6F0)" : "linear-gradient(#F8F3FF, #D9C7F5)",
    border: "2px solid #3B2A5E",
    boxShadow: "inset 0 1px 0 #fff, 0 2px 0 rgba(59,42,94,.3)",
    borderRadius: 10,
    color: "#3B2A5E",
  });

  const LookCell = ({ k, item, label }: { k: ReelKey; item: ClosetItem | null; label: string }) => (
    <button onClick={() => setTab(k)} className="relative aspect-square overflow-hidden rounded-xl"
      style={{ background: "linear-gradient(#F8F3FF, #E2D3F8)", border: `2px solid ${tab === k ? "#D9529F" : "#3B2A5E"}`, boxShadow: tab === k ? "0 0 0 2px #F27BC0" : undefined }}>
      {item?.image_path
        ? <ClothingPhoto path={item.image_path} alt={item.title} backdrop="none" className={flick(k) ? "blur-[2px]" : ""} />
        : <span className="grid h-full place-items-center text-[10px] text-[#6B5A8E]" style={PIXEL}>{label}</span>}
    </button>
  );

  return (
    <div className="-mx-4 -mt-4 p-3 sm:p-5 md:mx-0 md:mt-0 md:rounded-2xl" style={{ backgroundImage: LEOPARD, backgroundSize: "120px 120px" }}>
      {/* ================= the window ================= */}
      <div className="relative overflow-hidden rounded-[22px]" style={{ background: "#DCCBF5", border: `3px solid ${C.ink}`, boxShadow: "inset 0 2px 0 rgba(255,255,255,.7), 0 6px 0 rgba(59,42,94,.3)" }}>
        {/* title bar */}
        <div className="flex items-center gap-2 px-3 py-2 sm:px-4" style={{ background: "linear-gradient(#8F74D6, #6A50B2)", borderBottom: "3px solid #B9A3EE" }}>
          <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden className="hidden shrink-0 sm:block"><path d="M13.5 9a2.5 2.5 0 1 1 2.5 2.5v2M16 13.5 4 21h24z" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span className="hidden whitespace-nowrap text-2xl text-white sm:inline" style={{ ...SERIF, textShadow: "0 2px 0 rgba(59,42,94,.5)" }}>MyCloset <span className="text-sm" style={PIXEL}>v1.0</span></span>
          <span className="flex flex-1 items-center justify-center gap-3 text-lg tracking-[0.12em] text-white sm:text-3xl" style={{ ...BITS, textShadow: "0 2px 0 rgba(59,42,94,.5)" }}>
            <span className="text-base">✦</span>OUTFIT PICKER<span className="text-base">✦</span>
          </span>
          <span className="flex gap-1.5" aria-hidden>
            {["–", "□", "×"].map((g) => (
              <span key={g} className="grid h-6 w-6 place-items-center rounded-md text-sm font-bold sm:h-8 sm:w-8 sm:text-base"
                style={{ background: "linear-gradient(#F8F3FF, #CDB6F2)", border: "2px solid #3B2A5E", color: "#3B2A5E", boxShadow: "inset 0 1px 0 #fff" }}>{g}</span>
            ))}
          </span>
        </div>
        <div style={{ backgroundImage: LEOPARD, backgroundSize: "120px 120px" }}>
          <div>
            {loading ? (
              <div className="flex items-center gap-2 p-8 text-[#3B2A5E]" style={PIXEL}><Loader2 className="animate-spin" size={18} /> Loading closet…</div>
            ) : (
              <div className="relative grid gap-3 p-3 sm:p-4 md:grid-cols-[215px_1fr_210px]">
                {/* -------- categories -------- */}
                <div className="md:self-start md:space-y-3">
                <div className="grid grid-cols-5 gap-1.5 rounded-2xl p-1.5 md:grid-cols-1 md:gap-2 md:p-2" style={{ background: "#DCCBF5", border: "2px solid #3B2A5E" }}>
                  {REELS.map((r) => (
                    <button key={r.key} onClick={() => setTab(r.key)} title={r.label}
                      className="relative flex flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 md:flex-row md:gap-3 md:px-3 md:py-3" style={screenBtn(tab === r.key)}>
                      <span className="md:hidden"><CatIcon k={r.key} /></span><span className="hidden md:inline"><CatIcon k={r.key} size={40} /></span>
                      <span className="text-[9px] font-bold tracking-wide sm:text-[11px] md:text-lg md:tracking-normal md:whitespace-nowrap"><span className="sm:hidden">{({ top: "TOPS", bottom: "BOTTOMS", layer: "COATS", shoes: "SHOES", acc: "EXTRAS" } as Record<ReelKey, string>)[r.key]}</span><span className="hidden sm:inline md:hidden">{r.label.toUpperCase()}</span><span className="hidden md:inline">{r.label}</span></span>
                      {locked[r.key] && <Lock size={11} className="absolute right-1 top-1" />}
                    </button>
                  ))}
                </div>

                  <div className="hidden flex-col items-center rounded-2xl p-3 md:flex" style={{ backgroundImage: CHECK, backgroundSize: "36px 36px", border: "2px solid #3B2A5E" }}>
                    <div className="grid place-items-center rounded-xl bg-[#F3ECFE] px-4 py-2" style={{ border: "2px solid #3B2A5E" }}>
                      <CheckOutfit size={110} />
                      <span className="mt-1 text-sm text-[#3B2A5E]" style={SERIF}>Totally a look</span>
                    </div>
                  </div>
                </div>

                {/* -------- center: the piece you're browsing -------- */}
                <div className="min-w-0">
                  <div className="overflow-hidden rounded-2xl" style={{ border: "3px solid #3B2A5E" }}>
                    <div className="flex items-center justify-between px-2 py-1 text-[11px] font-bold text-white" style={{ ...PIXEL, background: "#3B2A5E" }}>
                      <span className="flex items-center gap-1">
                        {(["look", "piece"] as const).map((v) => (
                          <button key={v} onClick={() => setView(v)} className="rounded-md px-2 py-0.5 text-[11px]"
                            style={view === v ? { background: "#F3ECFE", color: "#3B2A5E" } : { background: "transparent", color: "#fff", border: "1px solid rgba(255,255,255,.5)" }}>
                            {v === "look" ? "Whole look" : tabReel.label}
                          </button>
                        ))}
                      </span>
                      <span>{list.length ? `${idx[tab] >= 0 ? idx[tab] + 1 : "–"} / ${list.length}` : "0"}</span>
                    </div>
                    <div className="relative aspect-[4/5] md:aspect-[5/5]" style={{ background: "radial-gradient(110% 80% at 50% 35%, #E9DEFC, #B9A0EA)" }}>
                      {view === "look" ? (
                        <div className="absolute inset-0 bottom-[7%]">
                          <OutfitFigure pieces={look} onePiece={onePiece} active={tab} blur={flick} onPick={setTab} />
                        </div>
                      ) : shown?.image_path ? (
                        <ClothingPhoto path={shown.image_path} alt={shown.title} backdrop="none" lazy={false} className={flick(tab) ? "blur-[3px]" : ""} />
                      ) : (
                        <div className="grid h-full place-items-center p-4 text-center text-sm text-[#6B5A8E]" style={PIXEL}>
                          {list.length ? "None selected" : <>No {tabReel.label.toLowerCase()} yet — <Link href="/add" className="underline">add some</Link></>}
                        </div>
                      )}
                      {shown && (
                        <div className="absolute inset-x-0 bottom-0 truncate px-2 py-1 text-center text-xs text-white" style={{ ...PIXEL, background: "rgba(59,42,94,.75)" }}>{view === "look" ? `${tabReel.label}: ${shown.title}` : shown.title}</div>
                      )}
                      <button onClick={() => setLocked((l) => ({ ...l, [tab]: !l[tab] }))}
                        className="absolute right-1.5 top-1.5 flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[10px] font-bold" style={screenBtn(locked[tab])}>
                        {locked[tab] ? <Lock size={11} /> : <Unlock size={11} />} {locked[tab] ? "LOCKED" : "LOCK"}
                      </button>
                    </div>
                  </div>

                  {/* Arrows: previous/next category on the outside, previous/next piece inside */}
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                    {[
                      { g: <svg viewBox="0 0 24 16" width="26" height="18" aria-hidden><path d="M12 2v12L3 8zM22 2v12l-9-6z" fill="currentColor" /></svg>, k: "pc", a: () => stepCategory(-1), l: "Previous category" },
                      { g: <svg viewBox="0 0 24 16" width="26" height="18" aria-hidden><path d="M16 2v12L7 8z" fill="currentColor" /></svg>, k: "pi", a: () => step(tab, -1), l: "Previous piece" },
                      { g: <svg viewBox="0 0 24 16" width="26" height="18" aria-hidden><path d="M8 2v12l9-6z" fill="currentColor" /></svg>, k: "ni", a: () => step(tab, 1), l: "Next piece" },
                      { g: <svg viewBox="0 0 24 16" width="26" height="18" aria-hidden><path d="M2 2v12l9-6zM12 2v12l9-6z" fill="currentColor" /></svg>, k: "nc", a: () => stepCategory(1), l: "Next category" },
                    ].map((b) => (
                      <button key={b.k} onClick={b.a} aria-label={b.l} title={b.l} disabled={spinning}
                        className="grid h-9 place-items-center disabled:opacity-50" style={{ ...screenBtn(), borderRadius: 999 }}>{b.g}</button>
                    ))}
                  </div>

                  {/* jump straight to a piece */}
                  {list.length > 0 && (
                    <div className="mt-1.5 flex gap-1.5 overflow-x-auto rounded-xl p-1" style={{ background: "#C9B2EE", border: "2px solid #3B2A5E" }}>
                      {tabReel.optional && (
                        <button onClick={() => choose(tab, -1)} className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-lg text-[9px] font-bold"
                          style={{ ...screenBtn(idx[tab] === -1) }}><Ban size={14} />NONE</button>
                      )}
                      {list.map((it, i) => (
                        <button key={it.id} onClick={() => choose(tab, i)} title={it.title} className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg"
                          style={{ background: "#F8F3FF", border: `2px solid ${idx[tab] === i ? "#D9529F" : "#3B2A5E"}`, boxShadow: idx[tab] === i ? "0 0 0 2px #F27BC0" : undefined }}>
                          <ClothingPhoto path={it.image_path} alt={it.title} backdrop="none" />
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="mt-2 flex items-center gap-3 rounded-2xl p-2 md:hidden" style={{ backgroundImage: CHECK, backgroundSize: "36px 36px", border: "2px solid #3B2A5E" }}>
                    <div className="grid place-items-center rounded-xl bg-[#F3ECFE] px-2 py-1" style={{ border: "2px solid #3B2A5E" }}><CheckOutfit size={64} /></div>
                    <span className="rounded-xl bg-[#F3ECFE] px-3 py-1 text-lg text-[#3B2A5E]" style={{ ...SERIF, border: "2px solid #3B2A5E" }}>Totally a look</span>
                  </div>
                </div>

                {/* -------- current look -------- */}
                <div className="rounded-2xl p-2 md:self-start" style={{ background: "#C9B2EE", border: "2px solid #3B2A5E" }}>
                  <div className="mb-2 text-center text-2xl text-[#3B2A5E]" style={SERIF}>Current Look</div>
                  <div className="grid grid-cols-3 gap-1.5 md:grid-cols-2">
                    <LookCell k="layer" item={look.layer} label="no layer" />
                    <LookCell k="top" item={look.top} label="top" />
                    <LookCell k="bottom" item={look.bottom} label={onePiece ? "one-piece" : "bottom"} />
                    <LookCell k="shoes" item={look.shoes} label="shoes" />
                    <LookCell k="acc" item={look.acc} label="no extras" />
                    <div className="grid aspect-square place-items-center rounded-xl text-center" style={{ background: "#3B2A5E", border: "2px solid #3B2A5E" }}>
                      {spinning ? <span className="animate-pulse text-[10px] text-[#EDE3FF]" style={PIXEL}>…</span> : verdict ? (
                        <div>
                          <div className="text-[11px] font-bold" style={{ ...PIXEL, color: verdict.match ? "#F3C6F0" : "#FFB39E" }}>{verdict.match ? "LOVE IT" : "NOT QUITE"}</div>
                          <div className="mt-0.5 flex justify-center gap-px">{[0, 1, 2, 3, 4].map((h) => <Heart key={h} size={9} color="#F3C6F0" fill={h < hearts ? "#F27BC0" : "transparent"} />)}</div>
                        </div>
                      ) : <span className="text-[9px] text-[#EDE3FF]" style={PIXEL}>PICK 2+</span>}
                    </div>
                  </div>
                </div>

                {/* -------- bottom buttons -------- */}
                <div className="grid grid-cols-2 gap-2 md:col-span-3 md:mx-auto md:w-[80%]">
                  <button onClick={() => spin(false)} disabled={spinning} className="rounded-2xl px-2 py-3 text-base italic text-[#2A1E45] disabled:opacity-70 sm:text-2xl lg:text-3xl"
                    style={{ ...PIXEL, background: "linear-gradient(#F8F3FF, #D9C7F5)", border: "2px solid #3B2A5E", boxShadow: "inset 0 2px 0 rgba(255,255,255,.45), 0 3px 0 rgba(59,42,94,.4)" }}>
                    <span className="inline-flex items-center gap-3 whitespace-nowrap"><svg viewBox="0 0 32 32" width="30" height="30" aria-hidden className="hidden sm:block"><path d="M13.5 9a2.5 2.5 0 1 1 2.5 2.5v2M16 13.5 4 21h24z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg> {spinning ? "Browsing…" : "Browse Outfits"}</span>
                  </button>
                  <button onClick={saveLook} disabled={spinning} className="rounded-2xl px-2 py-3 text-base italic text-[#2A1E45] disabled:opacity-70 sm:text-2xl lg:text-3xl"
                    style={{ ...PIXEL, background: "linear-gradient(#F8F3FF, #D9C7F5)", border: "2px solid #3B2A5E", color: "#3B2A5E", boxShadow: "inset 0 2px 0 #fff, 0 3px 0 rgba(59,42,94,.4)" }}>
                    <span className="inline-flex items-center gap-2 whitespace-nowrap"><Heart size={24} fill={saveMsg === "Look saved!" ? "#F27BC0" : "transparent"} /> {saveMsg === "Look saved!" ? "Saved!" : "Save Look"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ================= below the window ================= */}
      {!loading && (
        <div className="mt-4 space-y-3 rounded-xl p-3" style={{ background: C.body, border: `3px solid ${C.ink}` }}>
          {missing.length > 0 && (
            <p className="rounded-lg px-3 py-2 text-sm" style={{ background: C.well, border: `2px solid ${C.ink}`, color: C.ink }}>
              Add some {missing.join(", ")} to fill the closet — <Link href="/add" className="font-semibold underline underline-offset-2">add to closet</Link>.
            </p>
          )}
          {saveMsg && saveMsg !== "Look saved!" && <p className="text-sm text-[#B0302A]">{saveMsg}</p>}

          {verdict && !spinning && (
            <ul className="grid gap-x-4 gap-y-0.5 rounded-lg p-3 text-[13px] sm:grid-cols-2" style={{ background: C.well, border: `2px solid ${C.ink}`, color: C.ink }}>
              {verdict.lines.map((l) => (
                <li key={l.text} className="flex gap-1.5"><span style={{ color: l.ok ? "#3E8E57" : "#D0433A" }}>{l.ok ? "✓" : "✗"}</span><span className="first-letter:uppercase">{l.text}</span></li>
              ))}
            </ul>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => spin(true)} disabled={spinning} className="flex items-center justify-center gap-1.5 rounded-xl px-2 py-3 text-base font-bold disabled:opacity-60"
              style={{ ...bevel(C.panel), ...PIXEL, color: C.ink }}>
              <Sparkles size={18} /> Match me
            </button>
            <button onClick={wear} disabled={!verdict || spinning || logged} className="flex items-center justify-center gap-1.5 rounded-xl px-2 py-3 text-base font-bold disabled:opacity-70"
              style={{ ...bevel(logged ? "#9FD8AE" : C.pink), ...PIXEL, color: C.ink }}>
              <Check size={18} /> {logged ? "Logged!" : "Wear This!"}
            </button>
          </div>

          {saved.length > 0 && (
            <div>
              <div className="mb-1.5 text-lg" style={{ ...SERIF, color: C.ink }}>Saved looks</div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {saved.map((l) => (
                  <div key={l.id} className="relative flex-shrink-0">
                    <button onClick={() => loadLook(l.item_ids)} className="grid h-20 w-20 grid-cols-2 gap-0.5 overflow-hidden rounded-lg p-0.5"
                      style={{ background: "#F8F3FF", border: `2px solid ${C.ink}` }} title="Load this look">
                      {l.item_ids.slice(0, 4).map((id) => {
                        const it = byId(id);
                        return <div key={id} className="overflow-hidden">{it ? <ClothingPhoto path={it.image_path} alt={it.title} backdrop="none" /> : null}</div>;
                      })}
                    </button>
                    <button onClick={() => deleteLook(l.id)} aria-label="Delete look" className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold text-white" style={{ background: C.ink }}>×</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
