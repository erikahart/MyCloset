import { toUploadable } from "@/lib/toUploadable";

/**
 * Turns any picked photo (incl. iPhone HEIC) into a JPEG no larger than
 * `max` px on its long edge. Smaller files upload faster and stay under the
 * AI's image size limit.
 */
export async function prepareImage(file: File, max = 1600): Promise<{ blob: Blob; base64: string }> {
  const { blob: src } = await toUploadable(file);
  const bitmap = await createImageBitmap(src);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  const blob: Blob = await new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("Could not process photo"))), "image/jpeg", 0.86),
  );
  const base64 = await new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res((r.result as string).split(",")[1]);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });
  return { blob, base64 };
}
