"use client";
import { CATEGORIES, SEASONS, OCCASIONS, CONDITIONS, WARMTH, FORMALITY } from "@/lib/closet";
import { inp, Field, Chip } from "@/components/ui";
import type { ClosetStatus } from "@/types";
import { useEffect, useRef, useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";

/** Editable fields shared by "Add to closet" and the item detail page. */
export type ItemDraft = {
  title: string;
  category: string;
  subcategory: string;
  colors: string;       // comma-separated in the form
  pattern: string;
  material: string;
  brand: string;
  size: string;
  seasons: string[];
  warmth: number;
  formality: number;
  occasions: string[];
  condition: string;
  notes: string;
  status: ClosetStatus;
  price: string;
  shop_description: string;
};

export function draftToRow(d: ItemDraft) {
  const t = (s: string) => s.trim() || null;
  return {
    title: d.title.trim() || "Untitled piece",
    category: d.category,
    subcategory: t(d.subcategory),
    colors: d.colors.split(",").map((c) => c.trim()).filter(Boolean),
    pattern: t(d.pattern),
    material: t(d.material),
    brand: t(d.brand),
    size: t(d.size),
    seasons: d.seasons,
    warmth: d.warmth,
    formality: d.formality,
    occasions: d.occasions,
    condition: t(d.condition),
    notes: t(d.notes),
    status: d.status,
    price: d.status === "resell" && d.price ? Number(d.price) : null,
    shop_description: t(d.shop_description),
  };
}

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export default function ItemForm({
  d, set, showGone = false,
}: { d: ItemDraft; set: (d: ItemDraft) => void; showGone?: boolean }) {
  const u = (patch: Partial<ItemDraft>) => set({ ...d, ...patch });

  // Resale price suggestion
  const [pricing, setPricing] = useState(false);
  const [priceNote, setPriceNote] = useState<string | null>(null);
  const latest = useRef(d);
  latest.current = d;
  async function suggestPrice() {
    setPricing(true); setPriceNote(null);
    try {
      const res = await fetch("/api/price", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: d.title, category: d.category, subcategory: d.subcategory, brand: d.brand,
          material: d.material, colors: d.colors, pattern: d.pattern, size: d.size, condition: d.condition,
        }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "Couldn't estimate a price");
      set({ ...latest.current, price: String(j.price) });
      setPriceNote(j.low && j.high ? `Suggested $${j.price} (usually $${j.low}–$${j.high}). ${j.why ?? ""}` : j.why ?? null);
    } catch (err) {
      setPriceNote(err instanceof Error ? err.message : "Couldn't estimate a price");
    } finally {
      setPricing(false);
    }
  }
  // Picking "Resell" with no price fills one in automatically.
  const asked = useRef(false);
  useEffect(() => {
    if (d.status === "resell" && !d.price && !asked.current) { asked.current = true; suggestPrice(); }
    if (d.status !== "resell") asked.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d.status]);
  const statuses: { v: ClosetStatus; label: string; tone: "ink" | "rose" | "sage" }[] = [
    { v: "closet", label: "Keep in closet", tone: "ink" },
    { v: "resell", label: "Resell", tone: "rose" },
    { v: "donate", label: "Donate", tone: "sage" },
    ...(showGone ? [
      { v: "sold" as ClosetStatus, label: "Sold", tone: "ink" as const },
      { v: "donated" as ClosetStatus, label: "Donated", tone: "ink" as const },
    ] : []),
  ];

  return (
    <div className="space-y-4">
      <Field label="Name"><input className={inp} value={d.title} onChange={(e) => u({ title: e.target.value })} /></Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Category">
          <select className={inp} value={d.category} onChange={(e) => u({ category: e.target.value })}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Type"><input className={inp} placeholder="e.g. Cardigan" value={d.subcategory} onChange={(e) => u({ subcategory: e.target.value })} /></Field>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="Colors"><input className={inp} placeholder="navy, white" value={d.colors} onChange={(e) => u({ colors: e.target.value })} /></Field>
        <Field label="Pattern"><input className={inp} value={d.pattern} onChange={(e) => u({ pattern: e.target.value })} /></Field>
        <Field label="Brand"><input className={inp} value={d.brand} onChange={(e) => u({ brand: e.target.value })} /></Field>
        <Field label="Size"><input className={inp} placeholder="M, 8, 32x30" value={d.size} onChange={(e) => u({ size: e.target.value })} /></Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Warmth">
          <select className={inp} value={d.warmth} onChange={(e) => u({ warmth: Number(e.target.value) })}>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} · {WARMTH[n]}</option>)}
          </select>
        </Field>
        <Field label="Dressiness">
          <select className={inp} value={d.formality} onChange={(e) => u({ formality: Number(e.target.value) })}>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} · {FORMALITY[n]}</option>)}
          </select>
        </Field>
      </div>

      <Field label="Seasons">
        <div className="flex flex-wrap gap-2">
          {SEASONS.map((s) => (
            <Chip key={s} on={d.seasons.includes(s)} onClick={() => u({ seasons: toggle(d.seasons, s) })}>
              <span className="capitalize">{s}</span>
            </Chip>
          ))}
        </div>
      </Field>

      <Field label="Good for">
        <div className="flex flex-wrap gap-2">
          {OCCASIONS.map((o) => (
            <Chip key={o} on={d.occasions.includes(o)} onClick={() => u({ occasions: toggle(d.occasions, o) })}>{o}</Chip>
          ))}
        </div>
      </Field>

      <Field label="Notes (just for you)">
        <input className={inp} placeholder="e.g. runs small, needs a slip" value={d.notes} onChange={(e) => u({ notes: e.target.value })} />
      </Field>

      <div className="rounded-xl border border-line bg-paper p-4">
        <span className="mb-2 block text-xs font-medium uppercase tracking-wide text-ink-muted">What should happen with it?</span>
        <div className="flex flex-wrap gap-2">
          {statuses.map((s) => (
            <Chip key={s.v} tone={s.tone} on={d.status === s.v} onClick={() => u({ status: s.v })}>{s.label}</Chip>
          ))}
        </div>

        {(d.status === "resell" || d.status === "donate") && (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-ink-muted">
              {d.status === "resell"
                ? "This will show on your shop page with a price. Shoppers can reserve it for pickup."
                : "This will show on your shop page as free. Shoppers can claim it for pickup."}
            </p>
            <div className="grid grid-cols-2 gap-3">
              {d.status === "resell" && (
                <Field label="Price ($)">
                  <div className="flex gap-1.5">
                    <input className={inp} type="number" min="0" placeholder={pricing ? "…" : ""} value={d.price} onChange={(e) => u({ price: e.target.value })} />
                    <button type="button" onClick={suggestPrice} disabled={pricing} title="Suggest a price"
                      className="flex flex-shrink-0 items-center rounded-lg border border-line px-2.5 text-rose hover:bg-paper-sunk disabled:opacity-60">
                      {pricing ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                    </button>
                  </div>
                </Field>
              )}
              <Field label="Condition">
                <select className={inp} value={d.condition} onChange={(e) => u({ condition: e.target.value })}>
                  <option value="">—</option>
                  {CONDITIONS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </Field>
            </div>
            {d.status === "resell" && priceNote && <p className="text-xs text-ink-muted">{priceNote}</p>}
            <Field label="Shop description">
              <textarea className={`${inp} min-h-[84px] resize-y`} value={d.shop_description} onChange={(e) => u({ shop_description: e.target.value })} />
            </Field>
          </div>
        )}
      </div>
    </div>
  );
}
