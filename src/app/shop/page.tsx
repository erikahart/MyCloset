import { getShopItems } from "@/lib/shop";
import { getShopInfo } from "@/lib/owner";
import ShopHeader from "@/components/ShopHeader";
import ShopBrowser from "@/components/ShopBrowser";
import { MapPin } from "lucide-react";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export default async function ShopPage() {
  const [{ items, held, error }, { shopName, pickupInfo }] = await Promise.all([getShopItems(), getShopInfo()]);

  return (
    <main className="min-h-screen">
      <ShopHeader shopName={shopName} />
      <section className="mx-auto max-w-5xl px-6 py-10">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-deep">Pre-loved, ready to go</p>
        <h1 className="mt-1 font-display text-5xl">The closet sale</h1>
        <p className="mt-2 max-w-xl text-ink-muted">
          Pieces from my closet looking for a new home — some for sale, some free. Tap one to reserve or claim it for pickup.
        </p>
        {pickupInfo && (
          <p className="mt-4 flex max-w-xl items-start gap-2 rounded-xl border border-line bg-paper-raised px-4 py-3 text-sm text-ink-soft">
            <MapPin size={16} className="mt-0.5 flex-shrink-0 text-rose" /> {pickupInfo}
          </p>
        )}
        {error ? (
          <div className="mt-10 rounded-xl2 border border-ember/30 bg-ember-tint p-6 text-sm text-ember">
            The shop couldn&rsquo;t load right now. Please try again in a bit.
            <div className="mt-2 font-mono text-xs opacity-80">Details: {error}</div>
          </div>
        ) : items.length === 0 ? (
          <div className="mt-10 rounded-xl2 border border-dashed border-line-strong bg-paper-raised p-12 text-center text-ink-muted">
            Nothing up right now — check back soon.
          </div>
        ) : (
          <ShopBrowser items={items} heldIds={Array.from(held)} />
        )}
      </section>
    </main>
  );
}
