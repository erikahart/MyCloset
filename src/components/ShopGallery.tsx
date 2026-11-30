"use client";
import { useState } from "react";
import ClothingPhoto from "@/components/ClothingPhoto";

export default function ShopGallery({ paths, title }: { paths: string[]; title: string }) {
  const photos = paths.filter(Boolean);
  const [active, setActive] = useState(0);

  if (photos.length === 0) {
    return <div className="grid aspect-[4/5] place-items-center rounded-xl2 border border-line bg-paper-sunk text-ink-muted">No photo</div>;
  }

  return (
    <div>
      <div className="aspect-[4/5] overflow-hidden rounded-xl2 border border-line bg-paper-sunk">
        <ClothingPhoto path={photos[active]} alt={title} lazy={false} />
      </div>
      {photos.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {photos.map((p, i) => (
            <button key={p} onClick={() => setActive(i)}
              className={`h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border-2 ${i === active ? "border-ink" : "border-transparent"}`}>
              <ClothingPhoto path={p} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
