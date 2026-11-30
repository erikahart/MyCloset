import Link from "next/link";
import SourceFooter from "@/components/SourceFooter";
import { notFound } from "next/navigation";
import { getShopItem } from "@/lib/shop";
import { getOwnerById, shopHref } from "@/lib/owner";
import { money } from "@/lib/format";
import ShopHeader from "@/components/ShopHeader";
import ShopGallery from "@/components/ShopGallery";
import RequestBox from "@/components/RequestBox";
import { ArrowLeft, MapPin } from "lucide-react";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export default async function ShopItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { item, held } = await getShopItem(id);
  if (!item) notFound();
  const owner = await getOwnerById(item.user_id);
  const shopName = owner?.shop_name ?? "My Closet";
  const pickupInfo = owner?.pickup_info ?? null;
  const back = owner ? shopHref(owner) : "/shop";
  const free = item.status === "donate";

  return (
    <main className="min-h-screen">
      <ShopHeader shopName={shopName} href={back} />
      <section className="mx-auto max-w-5xl px-6 py-8">
        <Link href={back} className="mb-5 inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
          <ArrowLeft size={16} /> Back to the shop
        </Link>
        <div className="grid gap-8 md:grid-cols-2">
          <ShopGallery paths={item.image_path ? [item.image_path] : []} title={item.title} />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rose-deep">{item.subcategory || item.category}</p>
            <h1 className="mt-1 font-display text-4xl">{item.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {free
                ? <span className="rounded-full bg-sage-tint px-3 py-1 text-sm font-semibold text-sage">Free — donating</span>
                : <span className="font-display text-3xl">{money(item.price)}</span>}
              {item.condition && <span className="rounded-full bg-paper-sunk px-2.5 py-0.5 text-xs text-ink-muted">{item.condition}</span>}
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
              {item.size && (<><dt className="text-ink-muted">Size</dt><dd>{item.size}</dd></>)}
              {item.brand && (<><dt className="text-ink-muted">Brand</dt><dd>{item.brand}</dd></>)}
              {item.colors.length > 0 && (<><dt className="text-ink-muted">Color</dt><dd className="capitalize">{item.colors.join(", ")}</dd></>)}
            </dl>
            {item.shop_description && <p className="mt-4 whitespace-pre-line text-ink-soft">{item.shop_description}</p>}
            {pickupInfo && (
              <p className="mt-5 flex items-start gap-2 text-sm text-ink-soft"><MapPin size={16} className="mt-0.5 flex-shrink-0 text-rose" /> {pickupInfo}</p>
            )}
            <div className="mt-5">
              <RequestBox itemId={item.id} itemTitle={item.title} kind={free ? "claim" : "buy"} onHold={held} />
            </div>
          </div>
        </div>
      </section>
      <SourceFooter />
    </main>
  );
}
