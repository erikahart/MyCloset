/** Turn an Anthropic/SDK error into a short, useful message for the closet owner. */
export function aiErrorMessage(err: unknown, fallback: string): string {
  const e = err as { status?: number; message?: string; error?: { error?: { message?: string } } };
  const detail = e?.error?.error?.message || e?.message || "";
  if (/ANTHROPIC_API_KEY/i.test(detail)) return "The AI key is missing — add ANTHROPIC_API_KEY in Netlify.";
  if (e?.status === 401) return "The AI key was rejected — check ANTHROPIC_API_KEY in Netlify.";
  if (e?.status === 402 || /credit|billing/i.test(detail)) return "The AI account is out of credit — add credit at console.anthropic.com.";
  if (e?.status === 429) return "The AI is busy or a spending limit was hit — try again in a minute.";
  if (e?.status === 404 || /model/i.test(detail)) return `AI model problem: ${detail || "model not found"}`;
  return detail ? `${fallback} (${detail.slice(0, 160)})` : fallback;
}
