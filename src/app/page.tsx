import Link from "next/link";
import SourceFooter from "@/components/SourceFooter";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BrandMark } from "@/components/ui";
import { Camera, CloudSun, HeartHandshake } from "lucide-react";

export default async function Landing() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect("/today");

  return (
    <main className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2 font-display text-xl"><BrandMark /> My Closet</div>
        <div className="flex gap-2">
          <Link href="/shop" className="rounded-lg px-4 py-2 text-sm text-ink-soft hover:bg-paper-sunk">Shop</Link>
          <Link href="/login" className="rounded-lg border border-line px-4 py-2 text-sm hover:bg-paper-sunk">Sign in</Link>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-6 pb-16 pt-10 md:pt-20">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-rose-deep">Your wardrobe, sorted</p>
        <h1 className="max-w-3xl font-display text-5xl leading-[1.05] md:text-7xl">
          Know what to wear. Let go of what you don&rsquo;t.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-ink-muted">
          Photograph your closet once. Get outfit ideas built from your own clothes for today&rsquo;s weather and wherever you&rsquo;re headed — and pass on the pieces you&rsquo;re done with.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/login" className="rounded-xl bg-ink px-6 py-3 font-medium text-paper hover:bg-ink-soft">Open my closet</Link>
          <Link href="/shop" className="rounded-xl border border-line px-6 py-3 font-medium hover:bg-paper-sunk">Browse the shop</Link>
        </div>

        <div className="mt-16 grid gap-4 md:grid-cols-3">
          {[
            { icon: Camera, t: "Snap", d: "AI tags each piece: type, color, warmth, how dressy." },
            { icon: CloudSun, t: "Dress", d: "Outfits for the forecast and the occasion." },
            { icon: HeartHandshake, t: "Pass it on", d: "Resell or donate through your own shop page." },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="rounded-xl2 border border-line bg-paper-raised p-5 shadow-card">
              <Icon size={20} className="mb-3 text-rose" />
              <div className="font-display text-xl">{t}</div>
              <p className="mt-1 text-sm text-ink-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>
      <SourceFooter />
    </main>
  );
}
