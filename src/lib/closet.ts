// Wardrobe vocabularies shared by the add form, closet filters, and the AI prompts.

export const CATEGORIES = [
  "Tops", "Sweaters", "Bottoms", "Dresses", "Jumpsuits", "Outerwear",
  "Activewear", "Loungewear", "Shoes", "Bags", "Accessories", "Jewelry",
];

export const SEASONS = ["spring", "summer", "fall", "winter"];

export const OCCASIONS = [
  "Everyday", "Work", "Date night", "Party", "Wedding guest", "Formal",
  "Interview", "Workout", "Travel", "Errands", "Outdoors", "Lounge",
];

export const CONDITIONS = ["New with tags", "Like new", "Good", "Fair"];

export const WARMTH = ["", "Very light", "Light", "Medium", "Warm", "Very warm"];
export const FORMALITY = ["", "Loungewear", "Casual", "Smart casual", "Dressy", "Formal"];

export const STATUS_LABEL: Record<string, string> = {
  closet: "In closet",
  resell: "For sale",
  donate: "Donating",
  sold: "Sold",
  donated: "Donated",
};

export const STATUS_STYLE: Record<string, string> = {
  closet: "bg-paper-sunk text-ink-soft",
  resell: "bg-rose-tint text-rose-deep",
  donate: "bg-sage-tint text-sage",
  sold: "bg-paper-sunk text-ink-muted",
  donated: "bg-paper-sunk text-ink-muted",
};

/** Public URL for a photo in the closet-photos bucket (bucket is public). */
export function photoUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base}/storage/v1/object/public/closet-photos/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/** Cutouts (background removed) are stored as .webp/.png; original photos as .jpg. */
export const isCutout = (path: string | null | undefined) => !!path && /\.(webp|png)$/i.test(path);

/** The original photo kept alongside a cutout (abc.cut.webp → abc.jpg), or null for older cutouts. */
export const originalOf = (path: string | null | undefined) =>
  path && /\.cut\.(webp|png)$/i.test(path) ? path.replace(/\.cut\.(webp|png)$/i, ".jpg") : null;
