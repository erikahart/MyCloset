"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Heart, Search, PlusCircle } from "lucide-react";
import { CATEGORIES, STATUS_LABEL, STATUS_STYLE, photoUrl } from "@/lib/closet";
import { money } from "@/lib/format";
import { Chip, inp } from "@/components/ui";
import type { ClosetItem } from "@/types";

const TABS = [
  { key: "closet", label: "In closet", match: (s: string) => s === "closet" },
  { key: "shop", label: "On my shop", match: (s: string) => s === "resell" || s === "donate" },
  { key: "gone", label: "Sold & donated", match: (s: string) => s === "sold" || s === "donated" },
];

export default function ClosetBrowser({ items }: { items: ClosetItem[] }) {
  const [tab, setTab] = useState("closet");
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  const [favOnly, setFavOnly] = useState(false);

  const inTab = items.filter((i) => TABS.find((t) => t.key === tab)!.match(i.status));
  const cats = ["All", ...CATEGORIES.filter((c) => inTab.some((i) => i.category === c))];
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return inTab.filter((i) =>
      (cat === "All" || i.category === cat) &&
      (!favOnly || i.favorite) &&
      (!s || [i.title, i.brand, i.subcategory, ...i.colors, ...i.occasions].join(" ").toLowerCase().includes(s)),
    );
  }, [inTab, cat, q, favOnly]);

  if (items.length === 0) {
    return (
      <div className="rounded-xl2 border border-dashed border-line-strong bg-paper-raised p-10 text-center">
        <p className="text-ink-muted">Your closet is empty. Start by photographing a few favorite pieces.</p>
        <Link href="/add" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-paper">
          <PlusCircle size={16} /> Add your first piece
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="-mx-4 mb-4 flex gap-1 overflow-x-auto px-4">
        {TABS.map((t) => {
          const n = items.filter((i) => t.match(i.status)).length;
          return (
            <button key={t.key} onClick={() => { setTab(t.key); setCat("All"); }}
              className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm ${tab === t.key ? "bg-ink text-paper" : "text-ink-soft hover:bg-paper-sunk"}`}>
              {t.label} <span className="opacity-60">{n}</span>
            </button>
          );
        })}
      </div>

      <div className="mb-3 flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input className={`${inp} pl-9`} placeholder="Search color, brand, occasion…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button onClick={() => setFavOnly(!favOnly)} aria-label="Favorites only"
          className={`rounded-lg border px-3 ${favOnly ? "border-rose bg-rose-tint text-rose-deep" : "border-line text-ink-muted"}`}>
          <Heart size={17} fill={favOnly ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="-mx-4 mb-5 overflow-x-auto px-4">
        <div className="flex gap-2 pb-1">
          {cats.map((c) => <Chip key={c} on={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-xl2 border border-dashed border-line-strong bg-paper-raised p-10 text-center text-ink-muted">Nothing here yet.</div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {shown.map((i) => {
            const url = photoUrl(i.image_path);
            return (
              <Link key={i.id} href={`/closet/${i.id}`} className="group overflow-hidden rounded-xl2 border border-line bg-paper-raised shadow-card hover:border-line-strong">
                <div className="relative aspect-[4/5] bg-paper-sunk">
                  {url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={url} alt={i.title} loading="lazy" className="h-full w-full object-cover" />
                  ) : <div className="grid h-full place-items-center text-xs text-ink-muted">No photo</div>}
                  {i.favorite && <Heart size={16} fill="currentColor" className="absolute right-2.5 top-2.5 text-rose drop-shadow" />}
                  {i.status !== "closet" && (
                    <span className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLE[i.status]}`}>
                      {STATUS_LABEL[i.status]}{i.status === "resell" && i.price != null ? ` · ${money(i.price)}` : ""}
                    </span>
                  )}
                </div>
                <div className="p-3">
                  <div className="line-clamp-2 text-sm font-medium leading-snug">{i.title}</div>
                  <div className="mt-0.5 text-xs text-ink-muted">{[i.subcategory || i.category, i.colors[0]].filter(Boolean).join(" · ")}</div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
