"use client";
import Link from "next/link";
import { useState } from "react";
import { money } from "@/lib/format";
import { photoUrl } from "@/lib/closet";
import { Chip } from "@/components/ui";
import type { ShopItem } from "@/lib/shop";

export default function ShopBrowser({ items, heldIds }: { items: ShopItem[]; heldIds: string[] }) {
  const [kind, setKind] = useState<"all" | "resell" | "donate">("all");
  const [cat, setCat] = useState("All");
  const held = new Set(heldIds);
  const cats = ["All", ...Array.from(new Set(items.map((i) => i.category))).sort()];
  const shown = items.filter((i) => (kind === "all" || i.status === kind) && (cat === "All" || i.category === cat));
  const nFree = items.filter((i) => i.status === "donate").length;

  return (
    <>
      <div className="mt-6 flex flex-wrap gap-2">
        <Chip on={kind === "all"} onClick={() => setKind("all")}>Everything</Chip>
        <Chip tone="rose" on={kind === "resell"} onClick={() => setKind("resell")}>For sale</Chip>
        <Chip tone="sage" on={kind === "donate"} onClick={() => setKind("donate")}>Free{nFree ? ` (${nFree})` : ""}</Chip>
      </div>
      {cats.length > 2 && (
        <div className="-mx-6 mt-3 overflow-x-auto px-6">
          <div className="flex gap-2 pb-1">
            {cats.map((c) => <Chip key={c} on={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}
          </div>
        </div>
      )}

      {shown.length === 0 ? (
        <div className="mt-8 rounded-xl2 border border-dashed border-line-strong bg-paper-raised p-12 text-center text-ink-muted">Nothing here right now.</div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
          {shown.map((i) => {
            const url = photoUrl(i.image_path);
            return (
              <Link key={i.id} href={`/shop/${i.id}`} className="block overflow-hidden rounded-xl2 border border-line bg-paper-raised shadow-card hover:border-line-strong">
                <div className="relative aspect-[4/5] bg-paper-sunk">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {url ? <img src={url} alt={i.title} loading="lazy" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-ink-muted">No photo</div>}
                  {held.has(i.id) && <span className="absolute left-2.5 top-2.5 rounded-full bg-ink/85 px-2.5 py-1 text-xs font-medium text-paper">On hold</span>}
                </div>
                <div className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="line-clamp-2 text-sm font-medium leading-snug">{i.title}</h2>
                    {i.status === "donate"
                      ? <span className="flex-shrink-0 rounded-full bg-sage-tint px-2 py-0.5 text-xs font-semibold text-sage">Free</span>
                      : <span className="flex-shrink-0 font-display text-lg leading-none">{money(i.price)}</span>}
                  </div>
                  <div className="mt-1 text-xs text-ink-muted">{[i.size && `Size ${i.size}`, i.condition].filter(Boolean).join(" · ")}</div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
