import Link from "next/link";
import SourceFooter from "@/components/SourceFooter";
import { notFound } from "next/navigation";
import { getShopItems } from "@/lib/shop";
import { getOwners, getOwnerBySlug, shopHref, type Owner } from "@/lib/owner";
import ShopHeader from "@/components/ShopHeader";
import ShopBrowser from "@/components/ShopBrowser";
import { BrandMark } from "@/components/ui";
import { ArrowRight, MapPin } from "lucide-react";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ u?: string }> }) {
  const { u } = await searchParams;

  let owner: Owner | null = null;
  if (u) {
    owner = await getOwnerBySlug(u);
    if (!owner) notFound();
  } else {
    const owners = await getOwners();
    if (owners.length === 1) owner = owners[0];
    else return <Directory owners={owners} />;
  }

  const { items, held, error } = await getShopItems(owner.id);

  return (
    <main className="min-h-screen">
      <ShopHeader shopName={owner.shop_name} href={shopHref(owner)} />
      <section className="mx-auto max-w-5xl px-6 py-10">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-deep">Pre-loved, ready to go</p>
        <h1 className="mt-1 font-display text-5xl">The closet sale</h1>
        <p className="mt-2 max-w-xl text-ink-muted">
          Pieces from my closet looking for a new home — some for sale, some free. Tap one to reserve or claim it for pickup.
        </p>
        {owner.pickup_info && (
          <p className="mt-4 flex max-w-xl items-start gap-2 rounded-xl border border-line bg-paper-raised px-4 py-3 text-sm text-ink-soft">
            <MapPin size={16} className="mt-0.5 flex-shrink-0 text-rose" /> {owner.pickup_info}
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
      <SourceFooter />
    </main>
  );
}

/** Shown at /shop when there's more than one closet. */
async function Directory({ owners }: { owners: Owner[] }) {
  const { items } = await getShopItems();
  const counts = new Map<string, number>();
  items.forEach((i) => counts.set(i.user_id, (counts.get(i.user_id) ?? 0) + 1));

  return (
    <main className="min-h-screen">
      <header className="border-b border-line bg-paper-raised">
        <div className="mx-auto flex max-w-5xl items-center px-6 py-5 font-display text-xl"><BrandMark /><span className="ml-2">Closet sales</span></div>
      </header>
      <section className="mx-auto max-w-5xl px-6 py-10">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-deep">Pre-loved, ready to go</p>
        <h1 className="mt-1 font-display text-5xl">Pick a closet</h1>
        <p className="mt-2 max-w-xl text-ink-muted">Each closet has its own pieces and pickup spot.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {owners.map((o) => {
            const n = counts.get(o.id) ?? 0;
            return (
              <Link key={o.id} href={shopHref(o)} className="group rounded-xl2 border border-line bg-paper-raised p-5 shadow-card hover:border-line-strong">
                <div className="font-display text-2xl">{o.shop_name}</div>
                <div className="mt-1 text-sm text-ink-muted">{n ? `${n} piece${n === 1 ? "" : "s"} up now` : "Nothing up right now"}</div>
                {o.pickup_info && <div className="mt-3 flex items-start gap-1.5 text-sm text-ink-soft"><MapPin size={14} className="mt-0.5 flex-shrink-0 text-rose" />{o.pickup_info}</div>}
                <div className="mt-4 flex items-center gap-1 text-sm font-medium text-rose-deep">Browse <ArrowRight size={15} className="transition group-hover:translate-x-0.5" /></div>
              </Link>
            );
          })}
        </div>
        {owners.length === 0 && <p className="mt-8 text-ink-muted">No closets yet.</p>}
      </section>
      <SourceFooter />
    </main>
  );
}
