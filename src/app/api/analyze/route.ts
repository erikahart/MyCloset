import { NextResponse } from "next/server";
import { getAnthropic, VISION_MODEL, extractJSON } from "@/lib/anthropic";
import { requireOwner } from "@/lib/apiAuth";
import { aiErrorMessage } from "@/lib/aiError";
import { CATEGORIES, OCCASIONS } from "@/lib/closet";
import type { Analysis } from "@/types";

export const maxDuration = 60;

const MEDIA = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
type Media = (typeof MEDIA)[number];

const SYSTEM = `You are a personal stylist cataloguing a client's wardrobe from photos.
Identify the main clothing item, shoe, bag or accessory in the photo and return ONLY a JSON object (no prose, no markdown):
{
  "title": "short, specific name, e.g. 'Cream cable-knit crewneck sweater'",
  "category": one of ${JSON.stringify(CATEGORIES)},
  "subcategory": "e.g. Cardigan, Midi skirt, Ankle boots — or null",
  "colors": ["1-3 plain color names, main color first"],
  "pattern": "Solid, Striped, Floral, Plaid, etc. — or null",
  "material": "best guess, e.g. Wool blend, Denim, Leather — or null",
  "brand": "only if a label/logo is clearly visible, else null",
  "seasons": subset of ["spring","summer","fall","winter"],
  "warmth": 1-5 (1 = very light e.g. tank top, 5 = very warm e.g. parka),
  "formality": 1-5 (1 = loungewear, 2 = casual, 3 = smart casual, 4 = dressy, 5 = formal),
  "occasions": 2-4 picks from ${JSON.stringify(OCCASIONS)},
  "condition": one of "New with tags","Like new","Good","Fair",
  "shop_description": "2-3 friendly sentences a resale shopper would want: style, fabric, fit notes, visible condition",
  "resale_price": whole-dollar realistic US secondhand price
}`;

export async function POST(req: Request) {
  const { user } = await requireOwner();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { image?: string; media_type?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request body" }, { status: 400 }); }
  if (!body.image) return NextResponse.json({ error: "No image provided" }, { status: 400 });
  const mt: Media = MEDIA.includes(body.media_type as Media) ? (body.media_type as Media) : "image/jpeg";

  try {
    const msg = await getAnthropic().messages.create({
      model: VISION_MODEL,
      max_tokens: 1024,
      system: SYSTEM,
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: mt, data: body.image } },
          { type: "text", text: "Catalogue this piece. Return only the JSON object." },
        ],
      }],
    });
    const text = msg.content.filter((b) => b.type === "text").map((b) => (b as { text: string }).text).join("");
    const a = extractJSON<Analysis>(text);
    const clamp = (n: unknown) => Math.min(5, Math.max(1, Math.round(Number(n) || 3)));
    const analysis: Analysis = {
      ...a,
      category: CATEGORIES.includes(a.category) ? a.category : "Tops",
      colors: Array.isArray(a.colors) ? a.colors.slice(0, 3) : [],
      seasons: Array.isArray(a.seasons) ? a.seasons : [],
      occasions: Array.isArray(a.occasions) ? a.occasions.filter((o) => OCCASIONS.includes(o)) : [],
      warmth: clamp(a.warmth),
      formality: clamp(a.formality),
      resale_price: Math.max(0, Math.round(Number(a.resale_price) || 0)),
    };
    return NextResponse.json({ analysis });
  } catch (err) {
    console.error("analyze error", err);
    return NextResponse.json({ error: aiErrorMessage(err, "Could not read the photo. Try again.") }, { status: 502 });
  }
}
