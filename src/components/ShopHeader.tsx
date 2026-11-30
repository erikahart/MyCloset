import Link from "next/link";
import { BrandMark } from "@/components/ui";

export default function ShopHeader({ shopName, href = "/shop" }: { shopName: string; href?: string }) {
  return (
    <header className="border-b border-line bg-paper-raised">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Link href={href} className="flex items-center gap-2 font-display text-xl"><BrandMark /> {shopName}</Link>
      </div>
    </header>
  );
}
