export type ClosetStatus = "closet" | "resell" | "donate" | "sold" | "donated";

export interface ClosetItem {
  id: string;
  user_id: string;
  title: string;
  category: string;
  subcategory: string | null;
  colors: string[];
  pattern: string | null;
  material: string | null;
  brand: string | null;
  size: string | null;
  seasons: string[];
  warmth: number | null;
  formality: number | null;
  occasions: string[];
  condition: string | null;
  notes: string | null;
  image_path: string | null;
  status: ClosetStatus;
  price: number | null;
  shop_description: string | null;
  favorite: boolean;
  times_worn: number;
  last_worn: string | null;
  created_at: string;
  updated_at: string;
}

/** Shape returned by /api/analyze for a clothing photo. */
export interface Analysis {
  title: string;
  category: string;
  subcategory: string | null;
  colors: string[];
  pattern: string | null;
  material: string | null;
  brand: string | null;
  seasons: string[];
  warmth: number;
  formality: number;
  occasions: string[];
  condition: string;
  shop_description: string;
  resale_price: number;
}

export interface Weather {
  place: string;
  date: string;          // YYYY-MM-DD
  label: string;         // "Today" | "Tomorrow"
  high_f: number;
  low_f: number;
  feels_high_f: number;
  precip_chance: number; // %
  wind_mph: number;
  summary: string;       // "Light rain", "Clear", …
}

export interface Outfit {
  name: string;
  item_ids: string[];
  why: string;
  tip: string | null;
}

export interface ShopRequest {
  id: string;
  item_id: string;
  customer_id: string;
  customer_email: string | null;
  customer_name: string | null;
  note: string | null;
  kind: "buy" | "claim";
  status: "pending" | "confirmed" | "declined" | "completed";
  created_at: string;
}
