export const inp =
  "w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-rose focus:ring-2 focus:ring-rose/20";

export const btnPrimary =
  "flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3 font-medium text-paper hover:bg-ink-soft disabled:opacity-60";

export const btnGhost =
  "flex items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm text-ink-soft hover:bg-paper-sunk disabled:opacity-60";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-ink-muted">{label}</span>
      {children}
    </label>
  );
}

export function Chip({
  on, onClick, children, tone = "ink",
}: { on: boolean; onClick: () => void; children: React.ReactNode; tone?: "ink" | "rose" | "sage" }) {
  const active = tone === "rose" ? "border-rose bg-rose text-white" : tone === "sage" ? "border-sage bg-sage text-white" : "border-ink bg-ink text-paper";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-sm transition-colors ${
        on ? active : "border-line bg-paper-raised text-ink-soft hover:border-line-strong"
      }`}
    >
      {children}
    </button>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rose-deep">{children}</p>;
}

export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="flex-shrink-0 rounded-lg">
      <rect width="32" height="32" rx="8" fill="#241C26" />
      <path d="M13.8 10.2a2.2 2.2 0 1 1 2.2 2.2v2.1M16 14.5 6.5 21.5h19L16 14.5Z" fill="none" stroke="#F8E6EA" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16" cy="25" r="1.3" fill="#C9667F" />
    </svg>
  );
}
