import { NextResponse } from "next/server";
import { getAnthropic, TEXT_MODEL, extractJSON } from "@/lib/anthropic";
import { requireOwner } from "@/lib/apiAuth";
import { aiErrorMessage } from "@/lib/aiError";

export const maxDuration = 30;

/** Suggest a resale price (and a short shop blurb if missing) from an item's details. */
export async function POST(req: Request) {
  const { user } = await requireOwner();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid request body" }, { status: 400 }); }
  const field = (k: string) => (typeof b[k] === "string" && (b[k] as string).trim() ? `${k}: ${(b[k] as string).trim().slice(0, 120)}` : "");
  const details = ["title", "category", "subcategory", "brand", "material", "colors", "pattern", "size", "condition"].map(field).filter(Boolean).join("\n");
  if (!details) return NextResponse.json({ error: "Add a name or a few details first." }, { status: 400 });

  try {
    const msg = await getAnthropic().messages.create({
      model: TEXT_MODEL,
      max_tokens: 300,
      system: `You price secondhand clothing for a local pickup sale (like Facebook Marketplace or a yard sale, not a boutique).
Return ONLY JSON: {"price": whole US dollars, "low": whole dollars, "high": whole dollars, "why": "one short sentence"}.
Be realistic: most fast-fashion pieces sell for $3–$15; good brands, leather, wool or designer pieces for more. Unknown brand = assume mid-market.`,
      messages: [{ role: "user", content: `Price this piece:\n${details}` }],
    });
    const text = msg.content.filter((c) => c.type === "text").map((c) => (c as { text: string }).text).join("");
    const r = extractJSON<{ price: number; low?: number; high?: number; why?: string }>(text);
    const price = Math.max(1, Math.round(Number(r.price) || 0));
    return NextResponse.json({ price, low: r.low ?? null, high: r.high ?? null, why: r.why ?? null });
  } catch (err) {
    console.error("price error", err);
    return NextResponse.json({ error: aiErrorMessage(err, "Couldn't estimate a price right now.") }, { status: 502 });
  }
}
