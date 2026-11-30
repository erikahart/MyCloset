"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ItemForm, { draftToRow, type ItemDraft } from "@/components/ItemForm";
import { btnPrimary, btnGhost } from "@/components/ui";
import { STATUS_LABEL, STATUS_STYLE, isCutout, originalOf } from "@/lib/closet";
import ClothingPhoto from "@/components/ClothingPhoto";
import { cleanupItemPhoto, restoreOriginalPhoto, replaceItemPhoto, removeItemPhotos } from "@/lib/cleanupPhoto";
import type { ClosetItem } from "@/types";
import { ArrowLeft, Check, Heart, Loader2, Trash2, ExternalLink, Wand2, Undo2, Camera } from "lucide-react";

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
  const [cleaning, setCleaning] = useState<string | null>(null);
  const replaceRef = useRef<HTMLInputElement>(null);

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
    await removeItemPhotos(supabase, item!.image_path);
    await supabase.from("closet_items").delete().eq("id", id);
    router.push("/closet");
    router.refresh();
  }

  async function photoAction(label: string, fn: (onProgress: (l: string) => void) => Promise<string>) {
    setCleaning(label); setMsg(null);
    try {
      const path = await fn((l) => setCleaning(l));
      setItem({ ...item!, image_path: path });
      router.refresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Something went wrong with the photo");
    } finally {
      setCleaning(null);
    }
  }

  async function removeBg() {
    setCleaning("Removing background…"); setMsg(null);
    try {
      const path = await cleanupItemPhoto(supabase, item!, (l) => setCleaning(l));
      setItem({ ...item!, image_path: path });
      router.refresh();
    } catch (err) {
      setMsg(err instanceof Error ? `Couldn't remove the background: ${err.message}` : "Couldn't remove the background");
    } finally {
      setCleaning(null);
    }
  }

  const onShop = item.status === "resell" || item.status === "donate";

  return (
    <>
      <Link href="/closet" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft size={16} /> Back to closet
      </Link>

      <div className="grid gap-6 md:grid-cols-[minmax(0,320px)_1fr]">
        <div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-xl2 border border-line bg-paper-sunk">
            <ClothingPhoto path={item.image_path} alt={item.title} lazy={false} />
            {cleaning && (
              <div className="absolute inset-0 grid place-items-center bg-paper/70 p-4 text-center text-sm text-ink-soft backdrop-blur-sm">
                <span className="flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> {cleaning}</span>
              </div>
            )}
            <button onClick={toggleFav} aria-label="Favorite" className="absolute right-3 top-3 rounded-full bg-paper-raised/90 p-2 text-rose shadow">
              <Heart size={18} fill={item.favorite ? "currentColor" : "none"} />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[item.status]}`}>{STATUS_LABEL[item.status]}</span>
            <span>Worn {item.times_worn}×{item.last_worn ? ` · last ${new Date(item.last_worn + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {item.image_path && !isCutout(item.image_path) && (
              <button onClick={removeBg} disabled={!!cleaning} className={btnGhost}>
                <Wand2 size={15} className="text-rose" /> Remove background
              </button>
            )}
            {originalOf(item.image_path) && (
              <>
                <button onClick={() => photoAction("Switching back…", () => restoreOriginalPhoto(supabase, item))} disabled={!!cleaning} className={btnGhost}>
                  <Undo2 size={15} /> Use original photo
                </button>
                <button onClick={() => photoAction("Redoing cutout in detail…", (p) => cleanupItemPhoto(supabase, item, p, "best"))} disabled={!!cleaning} className={btnGhost}>
                  <Wand2 size={15} className="text-rose" /> Redo cutout (detailed)
                </button>
              </>
            )}
            <button onClick={() => replaceRef.current?.click()} disabled={!!cleaning} className={btnGhost}>
              <Camera size={15} /> Replace photo
            </button>
            <input ref={replaceRef} type="file" accept="image/*" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) photoAction("Uploading new photo…", (p) => replaceItemPhoto(supabase, item, f, p)); }} />
          </div>
          {isCutout(item.image_path) && !originalOf(item.image_path) && (
            <p className="mt-2 text-xs text-ink-muted">This cutout was made before originals were saved. If it doesn&rsquo;t look right, use Replace photo.</p>
          )}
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
