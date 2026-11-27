"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { prepareImage } from "@/lib/prepareImage";
import ItemForm, { draftToRow, type ItemDraft } from "@/components/ItemForm";
import { Eyebrow, btnPrimary } from "@/components/ui";
import type { Analysis } from "@/types";
import { Camera, Sparkles, RotateCcw, Check, PartyPopper } from "lucide-react";

function fromAnalysis(a: Analysis): ItemDraft {
  return {
    title: a.title ?? "", category: a.category ?? "Tops", subcategory: a.subcategory ?? "",
    colors: (a.colors ?? []).join(", "), pattern: a.pattern ?? "", material: a.material ?? "",
    brand: a.brand ?? "", size: "", seasons: a.seasons ?? [], warmth: a.warmth ?? 3,
    formality: a.formality ?? 2, occasions: a.occasions ?? [], condition: a.condition ?? "",
    notes: "", status: "closet", price: a.resale_price ? String(a.resale_price) : "",
    shop_description: a.shop_description ?? "",
  };
}

export default function AddPage() {
  const supabase = createClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "analyzing" | "review" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  const [d, setD] = useState<ItemDraft | null>(null);
  const [savedCount, setSavedCount] = useState(0);

  useEffect(() => { supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null)); }, [supabase]);

  async function onPick(f: File) {
    setError(null);
    setPhase("analyzing");
    try {
      const { blob, base64 } = await prepareImage(f);
      setBlob(blob);
      setPreview(URL.createObjectURL(blob));
      const res = await fetch("/api/analyze", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64, media_type: "image/jpeg" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't read the photo");
      setD(fromAnalysis(json.analysis));
      setPhase("review");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't read the photo");
      setPhase("idle");
    }
  }

  async function save() {
    if (!d || !blob || !userId) return;
    setPhase("saving"); setError(null);
    try {
      const path = `${userId}/${crypto.randomUUID()}.jpg`;
      const { error: upErr } = await supabase.storage.from("closet-photos").upload(path, blob, { contentType: "image/jpeg" });
      if (upErr) throw upErr;
      const { error: insErr } = await supabase.from("closet_items").insert({ ...draftToRow(d), user_id: userId, image_path: path });
      if (insErr) throw insErr;
      setSavedCount((n) => n + 1);
      setPhase("saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save");
      setPhase("review");
    }
  }

  function reset() {
    setBlob(null); setPreview(null); setD(null); setError(null); setPhase("idle");
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <>
      <Eyebrow>Cataloguing</Eyebrow>
      <h1 className="mb-6 font-display text-3xl">Add to closet</h1>

      {error && <p className="mb-4 rounded-lg bg-ember-tint px-4 py-2.5 text-sm text-ember">{error}</p>}

      {phase === "saved" ? (
        <div className="rounded-xl2 border border-line bg-paper-raised p-8 text-center shadow-card">
          <PartyPopper className="mx-auto mb-3 text-rose" />
          <div className="font-display text-2xl">Saved to your closet</div>
          <p className="mt-1 text-sm text-ink-muted">{savedCount} added this session.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button onClick={() => { reset(); setTimeout(() => inputRef.current?.click(), 50); }} className={btnPrimary}>
              <Camera size={17} /> Add another
            </button>
            <Link href="/closet" className="flex items-center rounded-xl border border-line px-4 py-3 text-sm hover:bg-paper-sunk">View closet</Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-[minmax(0,320px)_1fr]">
          <div>
            <div
              onClick={() => phase === "idle" && inputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f && phase === "idle") onPick(f); }}
              className={`grid aspect-[4/5] place-items-center overflow-hidden rounded-xl2 border-2 border-dashed bg-paper-raised text-center ${
                phase === "idle" ? "cursor-pointer border-line-strong hover:border-rose" : "border-line"
              }`}
            >
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="Selected piece" className="h-full w-full object-cover" />
              ) : (
                <div className="p-6 text-ink-muted">
                  <Camera className="mx-auto mb-3" />
                  <p className="font-medium text-ink">Take or upload a photo</p>
                  <p className="mt-1 text-xs">Lay it flat or hang it up — one piece per photo works best.</p>
                </div>
              )}
            </div>
            <input ref={inputRef} type="file" accept="image/*" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) onPick(f); }} />
            {preview && phase !== "analyzing" && (
              <button onClick={reset} className="mt-3 flex items-center gap-2 text-sm text-ink-muted hover:text-ink">
                <RotateCcw size={15} /> Start over
              </button>
            )}
          </div>

          <div>
            {phase === "idle" && (
              <div className="rounded-xl2 border border-line bg-paper-raised p-6 text-sm text-ink-muted shadow-card">
                Snap a piece and the AI will fill in what it is, its colors, how warm and how dressy it is, and what it&rsquo;s good for. Check it over, then save. You can also send it straight to your shop to resell or donate.
              </div>
            )}
            {phase === "analyzing" && (
              <div className="flex items-center gap-3 rounded-xl2 border border-line bg-paper-raised p-6 shadow-card">
                <Sparkles className="animate-pulse text-rose" />
                <span className="text-sm text-ink-muted">Looking at the piece&hellip;</span>
              </div>
            )}
            {d && (phase === "review" || phase === "saving") && (
              <div className="rounded-xl2 border border-line bg-paper-raised p-5 shadow-card">
                <ItemForm d={d} set={setD} />
                <button onClick={save} disabled={phase === "saving"} className={`${btnPrimary} mt-5 w-full`}>
                  <Check size={17} /> {phase === "saving" ? "Saving…" : "Save to closet"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
