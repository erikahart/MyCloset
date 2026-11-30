import { photoUrl, isCutout } from "@/lib/closet";

/**
 * Shows a clothing photo. Cutouts (background removed) sit on a soft studio
 * backdrop with a gentle shadow; regular photos fill the frame as before.
 *
 * backdrop="none" keeps the parent's color behind a cutout (used by Mix & match).
 */
export default function ClothingPhoto({
  path, alt, src, isCut, className = "", backdrop = "studio", fit = "cover", lazy = true,
}: {
  path?: string | null;
  src?: string | null;      // local preview URL (before upload)
  isCut?: boolean;          // set with src: is the preview a cutout?
  alt: string;
  className?: string;
  backdrop?: "studio" | "none";
  fit?: "cover" | "contain";
  lazy?: boolean;
}) {
  const url = src ?? photoUrl(path);
  const cut = isCut ?? isCutout(path);
  if (!url) return <div className={`grid place-items-center bg-paper-sunk text-xs text-ink-muted ${className}`}>No photo</div>;

  if (!cut) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt={alt} loading={lazy ? "lazy" : undefined} className={`h-full w-full object-${fit} ${className}`} />
    );
  }

  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}
      style={backdrop === "studio" ? { background: "radial-gradient(120% 85% at 50% 30%, #FFFFFF 0%, #F7F2ED 55%, #EDE5DE 100%)" } : undefined}>
      {backdrop === "studio" && (
        <div aria-hidden className="absolute inset-x-[18%] bottom-[5%] h-[6%] rounded-[50%] bg-ink/10 blur-md" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={alt} loading={lazy ? "lazy" : undefined}
        className="relative h-full w-full object-contain p-[4%]"
        style={{ filter: "drop-shadow(0 6px 10px rgba(36,28,38,.16))" }} />
    </div>
  );
}
