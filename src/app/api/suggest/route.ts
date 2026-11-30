import { NextResponse } from "next/server";
import { getAnthropic, TEXT_MODEL, extractJSON } from "@/lib/anthropic";
import { requireOwner } from "@/lib/apiAuth";
import { aiErrorMessage } from "@/lib/aiError";
import { WARMTH, FORMALITY } from "@/lib/closet";
import type { Outfit, Weather } from "@/types";

export const maxDuration = 60;

type Row = {
  id: string; title: string; category: string; subcategory: string | null; colors: string[];
  pattern: string | null; material: string | null; seasons: string[]; warmth: number | null;
  formality: number | null; occasions: string[]; favorite: boolean; last_worn: string | null;
};

const SYSTEM = `You are a warm, practical personal stylist. You build outfits ONLY from the client's own closet list.
Rules:
- Use only item ids that appear in the closet list. Never invent items.
- Each outfit needs a complete look: (a dress or jumpsuit) OR (a top + bottoms), plus shoes if any are in the closet. Add outerwear when it is cold, windy or wet. Accessories/bags/jewelry are optional extras.
- Dress for the weather: feels-like temperature, rain/snow chance and wind matter. Warmth is 1-5.
- Dress for the occasion: formality is 1-5. Respect the client's extra notes.
- Prefer items not worn recently; favorites are a plus. Make the outfits meaningfully different from each other.
- If the closet is missing something important (e.g. no rain jacket on a rainy day), say so in the tip.
Return ONLY JSON: {"outfits":[{"name":"short catchy name","item_ids":["…"],"why":"1-2 sentences on why it works for this weather and event","tip":"one styling tip or null"}]}`;

function describe(i: Row): string {
  const bits = [
    `${i.id}`,
    `${i.title} [${i.category}${i.subcategory ? "/" + i.subcategory : ""}]`,
    i.colors.length ? `colors: ${i.colors.join("/")}` : "",
    i.pattern ? `pattern: ${i.pattern}` : "",
    i.material ? `material: ${i.material}` : "",
    i.warmth ? `warmth ${i.warmth} (${WARMTH[i.warmth]})` : "",
    i.formality ? `formality ${i.formality} (${FORMALITY[i.formality]})` : "",
    i.seasons.length ? `seasons: ${i.seasons.join(",")}` : "",
    i.occasions.length ? `good for: ${i.occasions.join(", ")}` : "",
    i.favorite ? "FAVORITE" : "",
    i.last_worn ? `last worn ${i.last_worn}` : "",
  ];
  return "- " + bits.filter(Boolean).join(" | ");
}

export async function POST(req: Request) {
  const { supabase, user } = await requireOwner();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { weather?: Weather | null; event?: string; notes?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request body" }, { status: 400 }); }
  const event = (body.event || "Everyday").slice(0, 60);
  const notes = (body.notes || "").slice(0, 300);
  const w = body.weather;

  const { data } = await supabase
    .from("closet_items")
    .select("id,title,category,subcategory,colors,pattern,material,seasons,warmth,formality,occasions,favorite,last_worn")
    .eq("user_id", user.id)
    .eq("status", "closet")
    .limit(400);
  const items = (data ?? []) as Row[];
  if (items.length < 2) {
    return NextResponse.json({ error: "Add a few more pieces to your closet first — I need at least a top and a bottom (or a dress) to build outfits." }, { status: 400 });
  }

  const weatherText = w
    ? `${w.label} in ${w.place}: ${w.summary}, high ${w.high_f}°F (feels like ${w.feels_high_f}°F), low ${w.low_f}°F, ${w.precip_chance}% chance of precipitation, wind up to ${w.wind_mph} mph.`
    : "Weather unknown — suggest versatile layers.";

  const prompt = `WEATHER: ${weatherText}
EVENT: ${event}
${notes ? `CLIENT NOTES: ${notes}\n` : ""}
CLOSET (${items.length} pieces):
${items.map(describe).join("\n")}

Suggest 3 outfits.`;

  try {
    const msg = await getAnthropic().messages.create({
      model: TEXT_MODEL,
      max_tokens: 1500,
      system: SYSTEM,
      messages: [{ role: "user", content: prompt }],
    });
    const text = msg.content.filter((b) => b.type === "text").map((b) => (b as { text: string }).text).join("");
    const parsed = extractJSON<{ outfits: Outfit[] }>(text);
    const valid = new Set(items.map((i) => i.id));
    const outfits = (parsed.outfits ?? [])
      .map((o) => ({ ...o, item_ids: (o.item_ids ?? []).filter((id) => valid.has(id)) }))
      .filter((o) => o.item_ids.length >= 1)
      .slice(0, 3);
    if (!outfits.length) throw new Error("No usable outfits");
    return NextResponse.json({ outfits });
  } catch (err) {
    console.error("suggest error", err);
    return NextResponse.json({ error: aiErrorMessage(err, "Couldn't put outfits together just now. Try again.") }, { status: 502 });
  }
}
