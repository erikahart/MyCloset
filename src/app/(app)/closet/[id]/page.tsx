"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ItemForm, { draftToRow, type ItemDraft } from "@/components/ItemForm";
import { btnPrimary, btnGhost } from "@/components/ui";
import { photoUrl, STATUS_LABEL, STATUS_STYLE } from "@/lib/closet";
import type { ClosetItem } from "@/types";
import { ArrowLeft, Check, Heart, Loader2, Trash2, ExternalLink } from "lucide-react";

function toDraft(i: ClosetItem): ItemDraft {
  return {
    title: i.title, category: i.category, subcategory: i.subcategory ?? "", colors: i.colors.join(", "),
    pattern: i.pattern ?? "", material: i.material ?? "", brand: i.brand ?? "", size: i.size ?? "",
    seasons: i.seasons, warmth: i.warmth ?? 3, formality: i.formality ?? 2, occasions: i.occasions,
    condition: i.condition ?? "", notes: i.notes ?? "", status: i.status,
    price: i.price != null ? String(i.price) : "", shop_description: i.shop_description ?? "",
  };
}

export default function ItemPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const supabase = createClient();
  const [item, setItem] = useState<ClosetItem | null>(null);
  const [d, setD] = useState<ItemDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    supabase.from("closet_items").select("*").eq("id", id).single().then(({ data }) => {
      if (data) { setItem(data as ClosetItem); setD(toDraft(data as ClosetItem)); }
    });
  }, [id, supabase]);

  if (!item || !d) return <div className="flex items-center gap-2 text-ink-muted"><Loader2 className="animate-spin" size={18} /> Loading…</div>;

  async function save() {
    setBusy(true); setMsg(null);
    const { data, error } = await supabase.from("closet_items").update(draftToRow(d!)).eq("id", id).select().single();
    setBusy(false);
    if (error) { setMsg(error.message); return; }
    setItem(data as ClosetItem);
    setMsg("Saved");
    router.refresh();
  }

  async function toggleFav() {
    const { data } = await supabase.from("closet_items").update({ favorite: !item!.favorite }).eq("id", id).select().single();
    if (data) setItem(data as ClosetItem);
  }

  async function remove() {
    setBusy(true);
    if (item!.image_path) await supabase.storage.from("closet-photos").remove([item!.image_path]);
    await supabase.from("closet_items").delete().eq("id", id);
    router.push("/closet");
    router.refresh();
  }

  const url = photoUrl(item.image_path);
  const onShop = item.status === "resell" || item.status === "donate";

  return (
    <>
      <Link href="/closet" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft size={16} /> Back to closet
      </Link>

      <div className="grid gap-6 md:grid-cols-[minmax(0,320px)_1fr]">
        <div>
          <div className="relative overflow-hidden rounded-xl2 border border-line bg-paper-sunk">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {url ? <img src={url} alt={item.title} className="w-full object-cover" /> : <div className="grid aspect-[4/5] place-items-center text-ink-muted">No photo</div>}
            <button onClick={toggleFav} aria-label="Favorite" className="absolute right-3 top-3 rounded-full bg-paper-raised/90 p-2 text-rose shadow">
              <Heart size={18} fill={item.favorite ? "currentColor" : "none"} />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[item.status]}`}>{STATUS_LABEL[item.status]}</span>
            <span>Worn {item.times_worn}×{item.last_worn ? ` · last ${new Date(item.last_worn + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}</span>
          </div>
          {onShop && (
            <a href={`/shop/${item.id}`} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm text-rose-deep underline underline-offset-4">
              <ExternalLink size={14} /> See it on your shop
            </a>
          )}
        </div>

        <div className="rounded-xl2 border border-line bg-paper-raised p-5 shadow-card">
          <ItemForm d={d} set={setD} showGone />
          {msg && <p className={`mt-4 text-sm ${msg === "Saved" ? "text-sage" : "text-ember"}`}>{msg}</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={save} disabled={busy} className={`${btnPrimary} flex-1`}>
              {busy ? <Loader2 size={17} className="animate-spin" /> : <Check size={17} />} Save changes
            </button>
            {confirmDelete ? (
              <>
                <button onClick={remove} disabled={busy} className="rounded-xl bg-ember px-4 py-3 text-sm font-medium text-white">Yes, delete</button>
                <button onClick={() => setConfirmDelete(false)} className={btnGhost}>Cancel</button>
              </>
            ) : (
              <button onClick={() => setConfirmDelete(true)} className={btnGhost} aria-label="Delete"><Trash2 size={16} /> Delete</button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
