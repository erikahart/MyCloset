"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Sun, Shuffle, PlusCircle, Shirt, Inbox, Settings, ExternalLink, LogOut, Menu, X } from "lucide-react";
import { signOut } from "@/app/actions";
import { BrandMark } from "@/components/ui";

const NAV = [
  { href: "/today", label: "What to wear", icon: Sun },
  { href: "/mix", label: "Mix & match", icon: Shuffle },
  { href: "/add", label: "Add to closet", icon: PlusCircle },
  { href: "/closet", label: "My closet", icon: Shirt },
  { href: "/requests", label: "Shop requests", icon: Inbox },
  { href: "/settings", label: "Settings", icon: Settings },
];

function Brand() {
  return (
    <div className="flex items-center gap-2 font-display text-xl">
      <BrandMark /> My Closet
    </div>
  );
}

export default function Sidebar({ name, pending, shopSlug }: { name: string; pending: number; shopSlug: string | null }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [path]);

  const NavLinks = () => (
    <nav className="flex-1 space-y-1 p-3">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = path === href || path.startsWith(href + "/");
        return (
          <Link key={href} href={href}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
              active ? "bg-ink text-paper" : "text-ink-soft hover:bg-paper-sunk"
            }`}>
            <Icon size={17} />
            <span className="flex-1">{label}</span>
            {href === "/requests" && pending > 0 && (
              <span className="rounded-full bg-rose px-2 py-0.5 text-xs font-medium text-white">{pending}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  const Footer = () => (
    <div className="border-t border-line p-3">
      <a href={shopSlug ? `/shop?u=${encodeURIComponent(shopSlug)}` : "/shop"} target="_blank" rel="noreferrer"
        className="mb-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-ink-soft hover:bg-paper-sunk">
        <ExternalLink size={17} /> View my shop
      </a>
      <div className="mb-2 px-3 text-xs font-medium text-ink-soft">{name}</div>
      <a href="https://github.com/erikahart/MyCloset" target="_blank" rel="noreferrer" className="mb-1 block px-3 text-[11px] text-ink-muted underline-offset-2 hover:underline">Open source · AGPL-3.0</a>
      <form action={signOut}>
        <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-ink-muted hover:bg-paper-sunk">
          <LogOut size={17} /> Sign out
        </button>
      </form>
    </div>
  );

  return (
    <>
      <aside className="hidden w-60 flex-shrink-0 flex-col border-r border-line bg-paper-raised md:flex">
        <div className="border-b border-line px-5 py-5"><Brand /></div>
        <NavLinks />
        <Footer />
      </aside>

      <div className="fixed inset-x-0 top-0 z-40 flex items-center gap-3 border-b border-line bg-paper-raised px-4 py-3 md:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="-ml-1 rounded-lg p-2 text-ink-soft hover:bg-paper-sunk">
          <Menu size={22} />
        </button>
        <Brand />
        {pending > 0 && (
          <Link href="/requests" className="ml-auto rounded-full bg-rose px-2.5 py-1 text-xs font-medium text-white">{pending} new</Link>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 flex h-full w-72 max-w-[82%] flex-col bg-paper-raised shadow-xl">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <Brand />
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="-mr-2 rounded-lg p-2 text-ink-soft hover:bg-paper-sunk">
                <X size={22} />
              </button>
            </div>
            <NavLinks />
            <Footer />
          </div>
        </div>
      )}
    </>
  );
}
