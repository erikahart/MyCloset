/**
 * Background removal that runs on the phone/computer itself (no upload, no cost),
 * powered by @imgly/background-removal (AGPL-3.0 — see LICENSE).
 *
 * cutout(blob) returns a transparent image, trimmed to the garment and centered
 * with even padding on a 4:5 canvas, so every piece sits the same way on the
 * studio backdrop.
 */

type Progress = (label: string) => void;

type BgLib = {
  removeBackground: (src: Blob, config?: Record<string, unknown>) => Promise<Blob>;
  preload: (config?: Record<string, unknown>) => Promise<void>;
};

// Pre-built browser bundle of @imgly/background-removal 1.4.5 (see public/vendor).
// Loaded only when needed, straight from our own site — never bundled by Next.js.
const LIB_URL = "/vendor/background-removal.mjs";
let lib: Promise<BgLib> | null = null;
const load = () => (lib ??= import(/* webpackIgnore: true */ LIB_URL) as Promise<BgLib>);

const CONFIG: Record<string, unknown> = {
  model: "small", // ~40 MB, downloaded once and cached by the browser
  output: { format: "image/png" },
  ...(process.env.NEXT_PUBLIC_BG_ASSETS ? { publicPath: process.env.NEXT_PUBLIC_BG_ASSETS } : {}),
};

/** Start downloading the model early (e.g. when the Add page opens). */
export function warmUp() {
  load().then((m) => m.preload(CONFIG)).catch(() => {});
}

export async function cutout(src: Blob, onProgress?: Progress): Promise<Blob> {
  const m = await load();
  let announced = false;
  const raw = await m.removeBackground(src, {
    ...CONFIG,
    progress: (key: string, cur: number, total: number) => {
      if (!announced && key.startsWith("fetch") && total > 0 && cur < total) {
        announced = true;
        onProgress?.("Getting the cutout tool ready (first time only)…");
      }
    },
  });
  return frame(raw);
}

/** Trim transparent edges, then center on a 4:5 canvas with ~7% padding. */
async function frame(png: Blob): Promise<Blob> {
  const bmp = await createImageBitmap(png);
  const c = document.createElement("canvas");
  c.width = bmp.width; c.height = bmp.height;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0);
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);

  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) throw new Error("Couldn't find the garment in this photo");

  const w = maxX - minX + 1, h = maxY - minY + 1;
  // Tiny result usually means the model missed — let the caller fall back to the original.
  if (w * h < width * height * 0.02) throw new Error("Cutout too small");

  const pad = 0.07;
  const ratio = 4 / 5;
  let outH = h / (1 - 2 * pad);
  let outW = outH * ratio;
  if (w / (1 - 2 * pad) > outW) { outW = w / (1 - 2 * pad); outH = outW / ratio; }
  const scale = Math.min(1, 1400 / outH);
  const out = document.createElement("canvas");
  out.width = Math.round(outW * scale); out.height = Math.round(outH * scale);
  const o = out.getContext("2d")!;
  o.imageSmoothingQuality = "high";
  const dw = w * scale, dh = h * scale;
  o.drawImage(c, minX, minY, w, h, (out.width - dw) / 2, (out.height - dh) / 2, dw, dh);

  // WebP keeps transparency and is much smaller; Safari falls back to PNG on its own.
  const blob: Blob = await new Promise((res, rej) =>
    out.toBlob((b) => (b ? res(b) : rej(new Error("Could not save cutout"))), "image/webp", 0.9),
  );
  return blob;
}

/** File extension for a cutout blob (webp, or png on browsers that can't make webp). */
export const extFor = (b: Blob) => (b.type === "image/webp" ? "webp" : "png");
