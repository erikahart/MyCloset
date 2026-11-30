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

export async function cutout(src: Blob, onProgress?: Progress, quality: "fast" | "best" = "fast"): Promise<Blob> {
  const m = await load();
  let announced = false;
  const raw = await m.removeBackground(src, {
    ...CONFIG,
    ...(quality === "best" ? { model: "medium" } : {}),
    progress: (key: string, cur: number, total: number) => {
      if (!announced && key.startsWith("fetch") && total > 0 && cur < total) {
        announced = true;
        onProgress?.(quality === "best" ? "Getting the detailed cutout tool ready (first time only, ~80 MB)…" : "Getting the cutout tool ready (first time only)…");
      }
    },
  });
  return frame(raw, src);
}

/**
 * Make the garment solid. The model sometimes leaves dark or sheer fabric
 * partly see-through (a black top turns grey/white on a light backdrop).
 * Anything that isn't connected to the photo's edge through clearly-empty
 * pixels is part of the garment, so it becomes fully opaque; only the true
 * outline keeps soft edges.
 */
export function solidify(data: Uint8ClampedArray, width: number, height: number) {
  const n = width * height;
  const EMPTY = 40;                        // only clearly-empty pixels count as background
  const bg = new Uint8Array(n);            // 1 = background, reached from the photo's border
  const queue = new Int32Array(n);
  let head = 0, tail = 0;
  const push = (i: number) => { if (!bg[i] && data[i * 4 + 3] < EMPTY) { bg[i] = 1; queue[tail++] = i; } };
  for (let x = 0; x < width; x++) { push(x); push((height - 1) * width + x); }
  for (let y = 0; y < height; y++) { push(y * width); push(y * width + width - 1); }
  while (head < tail) {
    const i = queue[head++];
    const x = i % width;
    if (x > 0) push(i - 1);
    if (x < width - 1) push(i + 1);
    if (i >= width) push(i - width);
    if (i < n - width) push(i + width);
  }
  // Keep only the main item(s): drop small separate things — a pet's tail, a
  // hand, a bit of furniture — especially ones poking in from the photo's edge.
  // Pairs (two shoes, two earrings) survive because each is a big piece.
  const label = new Int32Array(n).fill(-1);
  const areas: number[] = [];
  const edge: boolean[] = [];
  for (let s0 = 0; s0 < n; s0++) {
    if (bg[s0] || label[s0] >= 0) continue;
    const id = areas.length;
    let area = 0, touches = false;
    head = 0; tail = 0;
    label[s0] = id; queue[tail++] = s0;
    while (head < tail) {
      const i = queue[head++];
      area++;
      const x = i % width, y = (i / width) | 0;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) touches = true;
      const nb = [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, y > 0 ? i - width : -1, y < height - 1 ? i + width : -1];
      for (const j of nb) if (j >= 0 && !bg[j] && label[j] < 0) { label[j] = id; queue[tail++] = j; }
    }
    areas.push(area); edge.push(touches);
  }
  const largest = Math.max(0, ...areas);
  // Separate pieces that poke in from the photo's edge are almost never the item.
  const drop = areas.map((a, id) => a < largest * 0.06 || (edge[id] && a < largest * 0.6));
  for (let i = 0; i < n; i++) if (label[i] >= 0 && drop[label[i]]) bg[i] = 1;

  // A thin rim (≤2px) next to the background keeps soft, anti-aliased edges.
  const rim = new Uint8Array(n);
  let frontier: number[] = [];
  for (let i = 0; i < n; i++) if (bg[i]) frontier.push(i);
  for (let step = 0; step < 2; step++) {
    const next: number[] = [];
    for (const i of frontier) {
      const x = i % width;
      const nb = [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width];
      for (const j of nb) if (j >= 0 && j < n && !bg[j] && !rim[j]) { rim[j] = 1; next.push(j); }
    }
    frontier = next;
  }
  for (let i = 0; i < n; i++) {
    const k = i * 4 + 3;
    if (bg[i]) data[k] = 0;
    else if (!rim[i]) data[k] = 255;               // inside the garment → fully solid
    else { const a = data[k]; data[k] = a > 160 ? 255 : Math.round(Math.max(0, a - 40) / 120 * 255); }
  }
}

/** Trim transparent edges, then center on a 4:5 canvas with ~7% padding. */
async function frame(png: Blob, original: Blob): Promise<Blob> {
  const bmp = await createImageBitmap(png);
  const c = document.createElement("canvas");
  c.width = bmp.width; c.height = bmp.height;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  // Colors always come from the original photo; the model only decides what's
  // solid. (Where the model wrongly erased something, its own pixels are black.)
  ctx.drawImage(await createImageBitmap(original), 0, 0, c.width, c.height);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0);
  const mask = ctx.getImageData(0, 0, c.width, c.height).data;
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = mask[i];
  solidify(img.data, img.width, img.height);
  ctx.putImageData(img, 0, 0);
  const { data, width, height } = img;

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

/**
 * Cutouts are saved next to their original photo:  abc.jpg  →  abc.cut.webp
 * so the original can always be restored.
 */
export const cutPathFor = (originalPath: string, cut: Blob) => originalPath.replace(/\.[a-z]+$/i, "") + ".cut." + extFor(cut);
