"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { money, since } from "@/lib/format";
import { photoUrl } from "@/lib/closet";
import { Eyebrow, btnGhost } from "@/components/ui";
import { Loader2, Check, X, Mail, PackageCheck } from "lucide-react";
import type { ShopRequest } from "@/types";

type Row = ShopRequest & { closet_items: { title: string; price: number | null; image_path: string | null } | null };

const BADGE: Record<string, string> = {
  pending: "bg-rose-tint text-rose-deep",
  confirmed: "bg-sky-tint text-sky",
  declined: "bg-paper-sunk text-ink-muted",
  completed: "bg-sage-tint text-sage",
};

export default function RequestsPage() {
  const supabase = createClient();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  async function load() {
    const { data } = await supabase
      .from("requests")
      .select("*, closet_items(title,price,image_path)")
      .order("created_at", { ascending: false });
    setRows((data ?? []) as unknown as Row[]);
    setLoading(false);
  }

  async function setStatus(id: string, status: Row["status"]) {
    setBusy(id);
    await supabase.from("requests").update({ status }).eq("id", id);
    await load();
    setBusy(null);
  }

  return (
    <>
      <Eyebrow>From your shop</Eyebrow>
      <h1 className="mb-2 font-display text-3xl">Shop requests</h1>
      <p className="mb-6 text-sm text-ink-muted">
        When someone reserves a piece you&rsquo;re selling or claims one you&rsquo;re donating, it lands here. Mark it handed off and the item moves to Sold or Donated.
      </p>

      {loading ? (
        <div className="flex items-center gap-2 text-ink-muted"><Loader2 className="animate-spin" size={18} /> Loading…</div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl2 border border-dashed border-line-strong bg-paper-raised p-10 text-center text-ink-muted">No requests yet.</div>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => {
            const url = photoUrl(r.closet_items?.image_path);
            return (
              <div key={r.id} className="rounded-xl2 border border-line bg-paper-raised p-4 shadow-card">
                <div className="flex items-start gap-3">
                  <div className="h-16 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-paper-sunk">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {url && <img src={url} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{r.closet_items?.title ?? "Item"}</div>
                    <div className="text-sm text-ink-muted">
                      {r.kind === "buy" ? `Buying · ${money(r.closet_items?.price)}` : "Claiming (free)"} · {since(r.created_at)}
                    </div>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${BADGE[r.status]}`}>{r.status}</span>
                </div>

                <div className="mt-3 rounded-lg bg-paper-sunk p-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Mail size={14} className="text-ink-muted" />
                    <span className="font-medium">{r.customer_name || "Shopper"}</span>
                    <a href={`mailto:${r.customer_email}`} className="text-rose-deep underline underline-offset-2">{r.customer_email}</a>
                  </div>
                  {r.note && <p className="mt-1 text-ink-soft">&ldquo;{r.note}&rdquo;</p>}
                </div>

                {(r.status === "pending" || r.status === "confirmed") && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {r.status === "pending" && (
                      <button onClick={() => setStatus(r.id, "confirmed")} disabled={busy === r.id}
                        className="flex items-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-sm font-medium text-paper disabled:opacity-60">
                        <Check size={15} /> Confirm
                      </button>
                    )}
                    <button onClick={() => setStatus(r.id, "completed")} disabled={busy === r.id} className={btnGhost}>
                      <PackageCheck size={15} /> Handed off
                    </button>
                    <button onClick={() => setStatus(r.id, "declined")} disabled={busy === r.id} className={btnGhost}>
                      <X size={15} /> Decline
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
