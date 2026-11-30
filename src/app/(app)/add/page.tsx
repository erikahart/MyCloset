"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { prepareImage } from "@/lib/prepareImage";
import { cutout, cutPathFor, warmUp } from "@/lib/cutout";
import ClothingPhoto from "@/components/ClothingPhoto";
import ItemForm, { draftToRow, type ItemDraft } from "@/components/ItemForm";
import { Eyebrow, Chip, btnPrimary, inp } from "@/components/ui";
import { CATEGORIES } from "@/lib/closet";
import type { Analysis, ClosetStatus } from "@/types";
import { Camera, Images, Sparkles, Check, Loader2, X, ChevronDown, ChevronUp, AlertCircle, RotateCcw, Wand2 } from "lucide-react";

type Card = {
  key: string;
  preview: string;
  blob: Blob | null;
  cut: Blob | null;                                   // background-removed version
  cutState: "pending" | "working" | "done" | "failed";
  cutNote?: string;
  base64: string | null;
  state: "waiting" | "analyzing" | "ready" | "error" | "saving" | "saved";
  error?: string;
  d: ItemDraft | null;
  open: boolean;
};

const BLANK: ItemDraft = {
  title: "", category: "Tops", subcategory: "", colors: "", pattern: "", material: "", brand: "", size: "",
  seasons: [], warmth: 3, formality: 2, occasions: [], condition: "", notes: "", status: "closet", price: "",
  shop_description: "",
};

function fromAnalysis(a: Analysis): ItemDraft {
  return {
    ...BLANK,
    title: a.title ?? "", category: a.category ?? "Tops", subcategory: a.subcategory ?? "",
    colors: (a.colors ?? []).join(", "), pattern: a.pattern ?? "", material: a.material ?? "",
    brand: a.brand ?? "", seasons: a.seasons ?? [], warmth: a.warmth ?? 3, formality: a.formality ?? 2,
    occasions: a.occasions ?? [], condition: a.condition ?? "",
    price: a.resale_price ? String(a.resale_price) : "", shop_description: a.shop_description ?? "",
  };
}

const CONCURRENCY = 2;

export default function AddPage() {
  const supabase = createClient();
  const cameraRef = useRef<HTMLInputElement>(null);
  const libraryRef = useRef<HTMLInputElement>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [savingAll, setSavingAll] = useState(false);
  const running = useRef(0);

  useEffect(() => { supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null)); }, [supabase]);
  useEffect(() => { warmUp(); }, []);

  // Cutouts are heavy, so they run one at a time.
  const cutChain = useRef<Promise<void>>(Promise.resolve());
  function queueCutout(key: string, blob: Blob) {
    patch(key, { cutState: "working", cutNote: undefined });
    cutChain.current = cutChain.current.then(async () => {
      try {
        const cut = await cutout(blob, (note) => patch(key, { cutNote: note }));
        patch(key, { cut, cutState: "done", cutNote: undefined, preview: URL.createObjectURL(cut) });
      } catch {
        patch(key, { cutState: "failed", cutNote: undefined }); // keep the original photo
      }
    });
  }

  const patch = (key: string, p: Partial<Card>) =>
    setCards((cs) => cs.map((c) => (c.key === key ? { ...c, ...p } : c)));

  function addFiles(files: FileList | null) {
    if (!files?.length) return;
    const fresh: Card[] = Array.from(files).filter((f) => f.type.startsWith("image/") || /\.hei[cf]$/i.test(f.name)).map((f) => ({
      key: crypto.randomUUID(), preview: "", blob: null, cut: null, cutState: "pending", base64: null, state: "waiting", d: null, open: false,
      file: f,
    } as Card & { file: File }));
    setCards((cs) => [...cs, ...fresh]);
    fresh.forEach((c) => queue.current.push({ key: c.key, file: (c as Card & { file: File }).file }));
    pump();
    if (cameraRef.current) cameraRef.current.value = "";
    if (libraryRef.current) libraryRef.current.value = "";
  }

  // Simple work queue so a big batch doesn't fire 30 AI calls at once.
  const queue = useRef<{ key: string; file: File }[]>([]);
  function pump() {
    while (running.current < CONCURRENCY && queue.current.length) {
      const job = queue.current.shift()!;
      running.current++;
      analyze(job.key, job.file).finally(() => { running.current--; pump(); });
    }
  }

  async function analyze(key: string, file: File | null, existing?: { blob: Blob; base64: string }) {
    patch(key, { state: "analyzing", error: undefined });
    try {
      const img = existing ?? (await prepareImage(file!));
      patch(key, { blob: img.blob, base64: img.base64, preview: URL.createObjectURL(img.blob) });
      if (!existing) queueCutout(key, img.blob);
      const res = await fetch("/api/analyze", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: img.base64, media_type: "image/jpeg" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't read the photo");
      patch(key, { state: "ready", d: fromAnalysis(json.analysis) });
    } catch (err) {
      patch(key, { state: "error", error: err instanceof Error ? err.message : "Couldn't read the photo", d: { ...BLANK } });
    }
  }

  /** Ask the AI for a resale price when "Resell" is picked and there's no price yet. */
  async function fillPrice(key: string, d: ItemDraft) {
    try {
      const res = await fetch("/api/price", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: d.title, category: d.category, subcategory: d.subcategory, brand: d.brand, material: d.material, colors: d.colors, condition: d.condition, size: d.size }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      setCards((cs) => cs.map((c) => (c.key === key && c.d && !c.d.price ? { ...c, d: { ...c.d, price: String(j.price) } } : c)));
    } catch (err) {
      patch(key, { error: err instanceof Error && err.message ? err.message : "Couldn't estimate a price" });
    }
  }

  async function saveOne(c: Card): Promise<boolean> {
    if (!c.d || !c.blob || !userId) return false;
    patch(c.key, { state: "saving" });
    try {
      // Always keep the original photo; the cutout sits next to it (abc.jpg + abc.cut.webp).
      const original = `${userId}/${crypto.randomUUID()}.jpg`;
      const { error: upErr } = await supabase.storage.from("closet-photos").upload(original, c.blob, { contentType: "image/jpeg" });
      if (upErr) throw upErr;
      let path = original;
      if (c.cut) {
        path = cutPathFor(original, c.cut);
        const { error: cutErr } = await supabase.storage.from("closet-photos").upload(path, c.cut, { contentType: c.cut.type });
        if (cutErr) path = original;
      }
      const { error: insErr } = await supabase.from("closet_items").insert({ ...draftToRow(c.d), user_id: userId, image_path: path });
      if (insErr) throw insErr;
      patch(c.key, { state: "saved", open: false });
      return true;
    } catch (err) {
      patch(c.key, { state: "ready", error: err instanceof Error ? err.message : "Couldn't save" });
      return false;
    }
  }

  async function saveAll() {
    setSavingAll(true);
    for (const c of cards.filter((c) => (c.state === "ready" || c.state === "error") && c.blob && c.d && c.cutState !== "working")) {
      await saveOne(c);
    }
    setSavingAll(false);
  }

  const counts = {
    total: cards.length,
    working: cards.filter((c) => c.state === "waiting" || c.state === "analyzing" || (c.cutState === "working" && c.state !== "saved")).length,
    ready: cards.filter((c) => (c.state === "ready" || c.state === "error") && c.blob && c.cutState !== "working").length,
    saved: cards.filter((c) => c.state === "saved").length,
  };

  return (
    <>
      <Eyebrow>Cataloguing</Eyebrow>
      <h1 className="mb-2 font-display text-3xl">Add to closet</h1>
      <p className="mb-6 text-sm text-ink-muted">
        Pick as many photos as you like — one piece per photo. Backgrounds are removed automatically and the AI tags each piece; check them over, then save them all at once.
      </p>

      <div className="mb-6 grid grid-cols-2 gap-3">
        <button onClick={() => libraryRef.current?.click()} className="flex flex-col items-center gap-2 rounded-xl2 border-2 border-dashed border-line-strong bg-paper-raised p-5 text-sm hover:border-rose">
          <Images className="text-rose" /> <span className="font-medium">Choose photos</span>
          <span className="text-xs text-ink-muted">Select many at once</span>
        </button>
        <button onClick={() => cameraRef.current?.click()} className="flex flex-col items-center gap-2 rounded-xl2 border-2 border-dashed border-line-strong bg-paper-raised p-5 text-sm hover:border-rose">
          <Camera className="text-rose" /> <span className="font-medium">Take a photo</span>
          <span className="text-xs text-ink-muted">One at a time</span>
        </button>
      </div>
      <input ref={libraryRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => addFiles(e.target.files)} />

      {cards.length > 0 && (
        <div className="sticky top-16 z-30 mb-4 flex flex-wrap items-center gap-3 rounded-xl2 border border-line bg-paper-raised/95 p-3 shadow-card backdrop-blur md:top-0">
          <div className="flex-1 text-sm text-ink-soft">
            {counts.working > 0 && <span className="mr-3 inline-flex items-center gap-1"><Sparkles size={14} className="animate-pulse text-rose" /> Tagging {counts.working}…</span>}
            <span className="mr-3">{counts.ready} ready</span>
            {cards.some((c) => c.cutNote) && <span className="mr-3 text-xs text-ink-muted">{cards.find((c) => c.cutNote)?.cutNote}</span>}
            {counts.saved > 0 && <span className="text-sage">{counts.saved} saved</span>}
          </div>
          {counts.saved > 0 && counts.ready === 0 && counts.working === 0 ? (
            <Link href="/closet" className="rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-paper">View closet</Link>
          ) : (
            <button onClick={saveAll} disabled={savingAll || counts.ready === 0} className={`${btnPrimary} py-2.5 text-sm`}>
              {savingAll ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
              Save {counts.ready || ""} to closet
            </button>
          )}
        </div>
      )}

      <div className="space-y-3">
        {cards.map((c) => (
          <div key={c.key} className={`rounded-xl2 border bg-paper-raised p-3 shadow-card ${c.state === "saved" ? "border-sage/40 opacity-70" : "border-line"}`}>
            <div className="flex gap-3">
              <div className="relative h-28 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-paper-sunk">
                {c.preview && <ClothingPhoto src={c.preview} isCut={c.cutState === "done"} alt="" lazy={false} />}
                {c.cutState === "working" && (
                  <span className="absolute inset-x-1 bottom-1 flex items-center justify-center gap-1 rounded bg-paper-raised/90 px-1 py-0.5 text-[10px] text-ink-soft">
                    <Wand2 size={10} className="animate-pulse text-rose" /> Cutting out…
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                {(c.state === "waiting" || c.state === "analyzing") && (
                  <div className="flex h-full items-center gap-2 text-sm text-ink-muted">
                    <Loader2 size={16} className="animate-spin" /> {c.state === "waiting" ? "Waiting…" : "Looking at the piece…"}
                  </div>
                )}

                {c.cutState === "failed" && c.state !== "saved" && (
                  <p className="text-xs text-ink-muted">Couldn&rsquo;t cut out the background — the original photo will be used.</p>
                )}
                {c.state === "saved" && (
                  <div className="flex h-full items-center gap-2 text-sm text-sage"><Check size={16} /> Saved — {c.d?.title}</div>
                )}

                {c.d && (c.state === "ready" || c.state === "error" || c.state === "saving") && (
                  <>
                    {c.error && (
                      <p className="flex items-center gap-1.5 text-xs text-ember">
                        <AlertCircle size={13} /> {c.error}
                        {c.blob && c.base64 && c.state === "error" && (
                          <button onClick={() => analyze(c.key, null, { blob: c.blob!, base64: c.base64! })} className="ml-1 inline-flex items-center gap-1 underline">
                            <RotateCcw size={12} /> Retry AI
                          </button>
                        )}
                      </p>
                    )}
                    <input className={inp} placeholder="Name" value={c.d.title} onChange={(e) => patch(c.key, { d: { ...c.d!, title: e.target.value } })} />
                    <div className="flex gap-2">
                      <select className={inp} value={c.d.category} onChange={(e) => patch(c.key, { d: { ...c.d!, category: e.target.value } })}>
                        {CATEGORIES.map((x) => <option key={x}>{x}</option>)}
                      </select>
                      <input className={`${inp} w-20`} placeholder="Size" value={c.d.size} onChange={(e) => patch(c.key, { d: { ...c.d!, size: e.target.value } })} />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {([["closet", "Keep", "ink"], ["resell", "Resell", "rose"], ["donate", "Donate", "sage"]] as const).map(([v, label, tone]) => (
                        <Chip key={v} tone={tone} on={c.d!.status === v} onClick={() => { patch(c.key, { d: { ...c.d!, status: v as ClosetStatus } }); if (v === "resell" && !c.d!.price) fillPrice(c.key, c.d!); }}>{label}</Chip>
                      ))}
                      {c.d.status === "resell" && (
                        <input className={`${inp} w-20`} type="number" min="0" placeholder="$" value={c.d.price} onChange={(e) => patch(c.key, { d: { ...c.d!, price: e.target.value } })} />
                      )}
                    </div>
                  </>
                )}
              </div>

              {c.state !== "saved" && c.state !== "saving" && (
                <button onClick={() => setCards((cs) => cs.filter((x) => x.key !== c.key))} aria-label="Remove" className="self-start rounded-lg p-1 text-ink-muted hover:bg-paper-sunk">
                  <X size={16} />
                </button>
              )}
            </div>

            {c.d && (c.state === "ready" || c.state === "error") && (
              <>
                <button onClick={() => patch(c.key, { open: !c.open })} className="mt-2 flex items-center gap-1 text-xs text-ink-muted hover:text-ink">
                  {c.open ? <ChevronUp size={14} /> : <ChevronDown size={14} />} {c.open ? "Hide details" : "All details"}
                </button>
                {c.open && (
                  <div className="mt-3 border-t border-line pt-3">
                    <ItemForm d={c.d} set={(d) => patch(c.key, { d })} />
                  </div>
                )}
              </>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
