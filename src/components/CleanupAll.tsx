"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { cleanupItemPhoto } from "@/lib/cleanupPhoto";
import { Wand2, Loader2, Check } from "lucide-react";

type Item = { id: string; user_id: string; image_path: string | null; title: string };

/** One tap to remove the background from every photo that still has one. */
export default function CleanupAll({ items }: { items: Item[] }) {
  const supabase = createClient();
  const router = useRouter();
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(0);
  const [failed, setFailed] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  if (!items.length && !finished) return null;

  async function run() {
    setRunning(true); setDone(0); setFailed(0); setFinished(false);
    for (const it of items) {
      setNote(`Working on “${it.title}”…`);
      try {
        await cleanupItemPhoto(supabase, it, (l) => setNote(l));
        setDone((n) => n + 1);
      } catch {
        setFailed((n) => n + 1);
      }
    }
    setNote(null); setRunning(false); setFinished(true);
    router.refresh();
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl2 border border-line bg-rose-tint/60 p-3.5 text-sm">
      <Wand2 size={18} className="text-rose-deep" />
      <div className="min-w-0 flex-1">
        {finished ? (
          <span className="flex items-center gap-1.5 text-ink-soft">
            <Check size={15} className="text-sage" /> Cleaned up {done} photo{done === 1 ? "" : "s"}
            {failed ? ` · ${failed} couldn't be done (they keep their original photo)` : ""}.
          </span>
        ) : running ? (
          <span className="text-ink-soft">
            {done + failed} of {items.length} done{note ? ` — ${note}` : ""} <span className="text-ink-muted">Keep this page open.</span>
          </span>
        ) : (
          <span className="text-ink-soft">{items.length} photo{items.length === 1 ? " still has its" : "s still have their"} original background.</span>
        )}
      </div>
      {!finished && (
        <button onClick={run} disabled={running}
          className="flex items-center gap-1.5 rounded-lg bg-ink px-3 py-2 font-medium text-paper disabled:opacity-60">
          {running ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />} {running ? "Cleaning up…" : "Remove backgrounds"}
        </button>
      )}
    </div>
  );
}
