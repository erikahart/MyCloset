"use client";

import { useEffect, useRef, useState } from "react";
import { photoUrl, isCutout } from "@/lib/closet";
import type { ClosetItem } from "@/types";

/**
 * Lays the pieces out the way they're worn: top on the waistband, bottoms
 * below, shoes at the hem, coat layered behind the top, bag at the hip.
 * Each cutout is measured (its visible pixels) so the pieces touch instead
 * of floating in their own empty frames.
 */

export type Slot = "top" | "bottom" | "layer" | "shoes" | "acc";
type Box = { x: number; y: number; w: number; h: number };
type Info = { nw: number; nh: number; bb: Box };

const cache = new Map<string, Info>();

function measure(url: string, cut: boolean, hanger = false): Promise<Info> {
  const ck = url + (hanger ? "#h" : "");
  const hit = cache.get(ck);
  if (hit) return Promise.resolve(hit);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const nw = img.naturalWidth, nh = img.naturalHeight;
      let bb: Box = { x: 0, y: 0, w: nw, h: nh };
      if (cut) {
        try {
          const k = Math.min(1, 240 / Math.max(nw, nh));
          const cw = Math.max(1, Math.round(nw * k)), ch = Math.max(1, Math.round(nh * k));
          const c = document.createElement("canvas"); c.width = cw; c.height = ch;
          const ctx = c.getContext("2d")!;
          ctx.drawImage(img, 0, 0, cw, ch);
          const d = ctx.getImageData(0, 0, cw, ch).data;
          // Count solid pixels per row/column and trim edges that only hold stray specks.
          const rows = new Array(ch).fill(0), cols = new Array(cw).fill(0);
          for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
            if (d[(y * cw + x) * 4 + 3] > 128) { rows[y]++; cols[x]++; }
          }
          const minR = Math.max(2, cw * 0.03), minC = Math.max(2, ch * 0.03);
          let y0 = 0, y1 = ch - 1, x0 = 0, x1 = cw - 1;
          while (y0 < ch && rows[y0] < minR) y0++;
          while (y1 > y0 && rows[y1] < minR) y1--;
          while (x0 < cw && cols[x0] < minC) x0++;
          while (x1 > x0 && cols[x1] < minC) x1--;
          // Hanger hook: thin rows at the very top (much narrower than the garment) — skip them.
          if (hanger) {
            const widest = Math.max(...rows.slice(y0, y1 + 1));
            const limit = y0 + Math.round((y1 - y0) * 0.22);
            let y = y0;
            while (y < limit && rows[y] < widest * 0.3) y++;
            if (y < limit) y0 = y;
          }
          if (x1 >= x0 && y1 >= y0) bb = { x: x0 / k, y: y0 / k, w: (x1 - x0 + 1) / k, h: (y1 - y0 + 1) / k };
        } catch { /* image not readable — use the whole frame */ }
      }
      const info = { nw, nh, bb };
      cache.set(ck, info);
      resolve(info);
    };
    img.onerror = () => resolve({ nw: 1, nh: 1, bb: { x: 0, y: 0, w: 1, h: 1 } });
    img.src = url;
  });
}

// Largest size of the visible garment that fits in maxW × maxH.
function fit(i: Info, maxW: number, maxH: number) {
  const s = Math.min(maxW / i.bb.w, maxH / i.bb.h);
  return { s, w: i.bb.w * s, h: i.bb.h * s };
}

export default function OutfitFigure({
  pieces, onePiece, active, blur, onPick,
}: {
  pieces: Partial<Record<Slot, ClosetItem | null>>;
  onePiece: boolean;
  active: Slot;
  blur: (k: Slot) => boolean;
  onPick: (k: Slot) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [infos, setInfos] = useState<Record<string, Info>>({});

  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const entries = (Object.entries(pieces) as [Slot, ClosetItem | null][])
    .filter(([k, it]) => it?.image_path && !(k === "bottom" && onePiece))
    .map(([k, it]) => ({ k, it: it!, url: photoUrl(it!.image_path)!, cut: isCutout(it!.image_path) }));
  const key = entries.map((e) => e.url).join("|");

  useEffect(() => {
    let live = true;
    Promise.all(entries.map((e) => measure(e.url, e.cut, e.k === "top" || e.k === "layer").then((i) => [e.url, i] as const))).then((r) => {
      if (live) setInfos(Object.fromEntries(r));
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const ready = entries.length > 0 && entries.every((e) => infos[e.url]) && size.w > 0;
  let form: { neckTop: number; torsoW: number; shoulderY: number; floor: number } | null = null;
  let formPx: { cx: number; neckTop: number; torsoW: number; shoulderY: number; floor: number; bottomY: number } | null = null;
  const placed: { k: Slot; it: ClosetItem; url: string; info: Info; r: Box; s: number; z: number }[] = [];

  if (ready) {
    const U = 100; // body height in layout units; scaled to the box at the end
    const get = (k: Slot) => entries.find((e) => e.k === k);
    const top = get("top"), bottom = get("bottom"), shoes = get("shoes"), layer = get("layer"), acc = get("acc");
    let y = 0;
    const rects: Partial<Record<Slot | "form", { r: Box; s: number }>> = {};

    if (top) {
      const f = onePiece ? fit(infos[top.url], 0.46 * U, 0.66 * U) : fit(infos[top.url], 0.44 * U, 0.36 * U);
      rects.top = { r: { x: -f.w / 2, y, w: f.w, h: f.h }, s: f.s };
      y += f.h * (onePiece ? 0.98 : 0.86); // the top's hem overlaps the waistband
    }
    if (bottom) {
      const f = fit(infos[bottom.url], 0.36 * U, 0.52 * U);
      rects.bottom = { r: { x: -f.w / 2, y, w: f.w, h: f.h }, s: f.s };
      y += f.h * 0.94;
    }
    if (shoes) {
      const f = fit(infos[shoes.url], 0.32 * U, 0.16 * U);
      rects.shoes = { r: { x: -f.w / 2, y, w: f.w, h: f.h }, s: f.s };
      y += f.h;
    }
    if (layer) {
      // Worn open over the top: as wide as the shoulders plus a little.
      const ref = rects.top?.r ?? rects.bottom?.r;
      const maxW = ref ? Math.max(ref.w * 1.2, 0.3 * U) : 0.5 * U;
      const f = fit(infos[layer.url], Math.min(maxW, 0.6 * U), 0.55 * U);
      const ly = ref ? ref.y - 0.015 * U : 0;
      rects.layer = { r: { x: -f.w / 2, y: ly, w: f.w, h: f.h }, s: f.s };
      y = Math.max(y, ly + f.h);
    }
    // Dress form behind the clothes: neck above the top, stand down to the floor.
    const first = rects.top?.r ?? rects.layer?.r ?? rects.bottom?.r;
    if (first) {
      const neckTop = first.y - 0.09 * U;
      const torsoW = (rects.top?.r.w ?? rects.bottom?.r.w ?? 0.3 * U) * 0.42;
      form = { neckTop, torsoW, shoulderY: first.y + 0.02 * U, floor: y + 0.015 * U };
      rects.form = { r: { x: -torsoW / 2, y: neckTop, w: torsoW, h: y + 0.03 * U - neckTop }, s: 1 };
    }
    if (acc) {
      const f = fit(infos[acc.url], 0.2 * U, 0.2 * U);
      const widest = Math.max(rects.top?.r.w ?? 0, rects.bottom?.r.w ?? 0, rects.layer ? rects.layer.r.w * 0.8 : 0, 0.2 * U);
      const hip = rects.bottom ? rects.bottom.r.y + 0.04 * U : (rects.top ? rects.top.r.y + rects.top.r.h * 0.6 : 0);
      rects.acc = { r: { x: widest / 2 - f.w * 0.25, y: hip, w: f.w, h: f.h }, s: f.s };
      y = Math.max(y, hip + f.h);
    }

    // Scale the whole outfit to fit the box, centered.
    const all = Object.values(rects).map((v) => v!.r);
    const minX = Math.min(...all.map((r) => r.x)), maxX = Math.max(...all.map((r) => r.x + r.w));
    const minY = Math.min(...all.map((r) => r.y)), maxY = Math.max(...all.map((r) => r.y + r.h));
    const pad = 0.05;
    const k = Math.min((size.w * (1 - 2 * pad)) / (maxX - minX), (size.h * (1 - 2 * pad)) / (maxY - minY));
    const ox = (size.w - (maxX - minX) * k) / 2 - minX * k, oy = (size.h - (maxY - minY) * k) / 2 - minY * k;
    if (form) {
      const hem = Math.max(rects.top ? rects.top.r.y + rects.top.r.h : 0, rects.bottom ? rects.bottom.r.y + rects.bottom.r.h * 0.6 : 0);
      formPx = { cx: ox, neckTop: oy + form.neckTop * k, torsoW: form.torsoW * k, shoulderY: oy + form.shoulderY * k, floor: oy + form.floor * k, bottomY: oy + hem * k };
    }
    const order: Slot[] = ["bottom", "shoes", "top", "layer", "acc"];
    for (const slot of order) {
      const v = rects[slot]; const e = get(slot);
      if (!v || !e) continue;
      placed.push({
        k: slot, it: e.it, url: e.url, info: infos[e.url], s: v.s * k,
        r: { x: ox + v.r.x * k, y: oy + v.r.y * k, w: v.r.w * k, h: v.r.h * k },
        z: order.indexOf(slot) + 1,
      });
    }
  }

  return (
    <div ref={ref} className="absolute inset-0">
      {!entries.length && (
        <div className="grid h-full place-items-center p-4 text-center text-sm text-[#6B5A8E]">Pick some pieces — or hit Browse Outfits</div>
      )}
      {formPx && (
        <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" style={{ zIndex: 0 }}>
          {(() => {
            const { cx, neckTop, torsoW, shoulderY, floor, bottomY } = formPx;
            const nw = torsoW * 0.34, sw = torsoW * 0.72;
            const torso = `M${cx - nw / 2},${neckTop + nw * 0.9} L${cx - nw / 2},${shoulderY - nw * 0.3}
              C${cx - sw * 0.9},${shoulderY} ${cx - sw},${shoulderY + nw} ${cx - sw * 0.85},${shoulderY + sw * 0.9}
              C${cx - sw * 0.6},${shoulderY + sw * 1.6} ${cx - sw * 0.8},${shoulderY + sw * 2.1} ${cx - sw * 0.7},${shoulderY + sw * 2.4}
              L${cx + sw * 0.7},${shoulderY + sw * 2.4}
              C${cx + sw * 0.8},${shoulderY + sw * 2.1} ${cx + sw * 0.6},${shoulderY + sw * 1.6} ${cx + sw * 0.85},${shoulderY + sw * 0.9}
              C${cx + sw},${shoulderY + nw} ${cx + sw * 0.9},${shoulderY} ${cx + nw / 2},${shoulderY - nw * 0.3}
              L${cx + nw / 2},${neckTop + nw * 0.9} Z`;
            const poleTop = Math.min(bottomY, shoulderY + sw * 2.4);
            return (
              <g>
                <rect x={cx - 2.5} y={poleTop} width={5} height={Math.max(0, floor - poleTop)} rx={2} fill="#6B4A3A" />
                <ellipse cx={cx} cy={floor} rx={sw * 0.75} ry={Math.max(3, sw * 0.12)} fill="#6B4A3A" opacity={0.85} />
                <path d={torso} fill="#F4ECE2" stroke="#3B2A5E" strokeOpacity={0.35} strokeWidth={1.5} />
                <ellipse cx={cx} cy={neckTop + nw * 0.9} rx={nw / 2} ry={nw * 0.22} fill="#E7DCCD" stroke="#3B2A5E" strokeOpacity={0.35} strokeWidth={1.2} />
                <circle cx={cx} cy={neckTop + nw * 0.35} r={nw * 0.28} fill="#6B4A3A" />
              </g>
            );
          })()}
        </svg>
      )}
      {placed.map(({ k, it, url, info, r, s, z }) => k === "layer" && placed.some((p) => p.k === "top") ? (
        // Jacket worn open: left and right halves over the shoulders, the top shows down the middle.
        <button key={k} onClick={() => onPick(k)} title={it.title} aria-label={it.title}
          className="absolute transition-[filter] duration-200"
          style={{ left: r.x, top: r.y, width: r.w, height: r.h, zIndex: z,
            filter: active === k ? "drop-shadow(0 0 5px #F27BC0) drop-shadow(0 0 2px #fff)" : "drop-shadow(2px 4px 5px rgba(59,42,94,.3))" }}>
          {(["inset(0 57% 0 0)", "inset(0 0 0 57%)"] as const).map((clip) => (
            <span key={clip} className="absolute inset-0 overflow-hidden" style={{ clipPath: clip }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" draggable={false} className={blur(k) ? "blur-[3px]" : ""}
                style={{ position: "absolute", maxWidth: "none", width: info.nw * s, height: info.nh * s, left: -info.bb.x * s, top: -info.bb.y * s }} />
            </span>
          ))}
        </button>
      ) : (
        <button key={k} onClick={() => onPick(k)} title={it.title} aria-label={it.title}
          className="absolute overflow-visible transition-[filter] duration-200"
          style={{ left: r.x, top: r.y, width: r.w, height: r.h, zIndex: z,
            filter: active === k ? "drop-shadow(0 0 5px #F27BC0) drop-shadow(0 0 2px #fff)" : "drop-shadow(0 4px 6px rgba(59,42,94,.22))" }}>
          <span className="absolute inset-0 overflow-hidden" style={!isCutout(it.image_path) ? { borderRadius: 8 } : undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" draggable={false} className={blur(k) ? "blur-[3px]" : ""}
              style={{ position: "absolute", maxWidth: "none", width: info.nw * s, height: info.nh * s, left: -info.bb.x * s, top: -info.bb.y * s }} />
          </span>
        </button>
      ))}
    </div>
  );
}
