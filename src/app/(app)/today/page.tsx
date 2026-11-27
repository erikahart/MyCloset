"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { forecast, geocode, type Place } from "@/lib/weather";
import { photoUrl } from "@/lib/closet";
import { Chip, Eyebrow, btnPrimary, btnGhost, inp } from "@/components/ui";
import type { ClosetItem, Outfit, Weather } from "@/types";
import { CloudSun, Droplets, Loader2, LocateFixed, MapPin, Sparkles, Wind, Check, RefreshCw } from "lucide-react";

const EVENTS = [
  "Everyday", "Work", "Date night", "Party", "Wedding guest", "Formal",
  "Interview", "Workout", "Travel", "Errands", "Outdoors", "Lounge",
];

export default function TodayPage() {
  const supabase = createClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [days, setDays] = useState<Weather[] | null>(null);
  const [day, setDay] = useState(0);
  const [placeInput, setPlaceInput] = useState("");
  const [wxState, setWxState] = useState<"loading" | "ready" | "need-place" | "error">("loading");
  const [event, setEvent] = useState("Everyday");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<Record<string, ClosetItem>>({});
  const [outfits, setOutfits] = useState<Outfit[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [worn, setWorn] = useState<number | null>(null);

  // Load closet + saved home location, then try the phone's location.
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);
      const [{ data: prof }, { data: closet }] = await Promise.all([
        supabase.from("profiles").select("home_place,home_lat,home_lon").eq("id", user.id).single(),
        supabase.from("closet_items").select("*").eq("status", "closet"),
      ]);
      const map: Record<string, ClosetItem> = {};
      (closet ?? []).forEach((i) => { map[(i as ClosetItem).id] = i as ClosetItem; });
      setItems(map);

      const saved: Place | null = prof?.home_lat != null && prof?.home_lon != null
        ? { name: prof.home_place || "Home", lat: prof.home_lat, lon: prof.home_lon } : null;

      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => loadWeather({ name: "Your location", lat: pos.coords.latitude, lon: pos.coords.longitude }),
          () => (saved ? loadWeather(saved) : setWxState("need-place")),
          { timeout: 8000, maximumAge: 30 * 60 * 1000 },
        );
      } else if (saved) loadWeather(saved);
      else setWxState("need-place");
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadWeather(p: Place) {
    setWxState("loading");
    try {
      setPlace(p);
      setDays(await forecast(p));
      setWxState("ready");
    } catch {
      setWxState("error");
    }
  }

  async function usePlace(e: React.FormEvent) {
    e.preventDefault();
    const p = await geocode(placeInput);
    if (!p) { setError("Couldn't find that place. Try a city name or 5-digit ZIP."); return; }
    setError(null);
    loadWeather(p);
    if (userId) await supabase.from("profiles").update({ home_place: p.name, home_lat: p.lat, home_lon: p.lon }).eq("id", userId);
  }

  async function suggest() {
    setBusy(true); setError(null); setOutfits(null); setWorn(null);
    try {
      const res = await fetch("/api/suggest", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weather: days?.[day] ?? null, event, notes }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't build outfits");
      setOutfits(json.outfits);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't build outfits");
    } finally {
      setBusy(false);
    }
  }

  async function wearIt(idx: number) {
    if (!outfits || !userId) return;
    const o = outfits[idx];
    const w = days?.[day];
    const date = w?.date ?? new Date().toISOString().slice(0, 10);
    await supabase.from("outfit_log").insert({
      user_id: userId, item_ids: o.item_ids, event,
      weather: w ? `${w.summary}, ${w.high_f}°/${w.low_f}°F` : null, worn_on: date,
    });
    await Promise.all(o.item_ids.map((id) =>
      supabase.from("closet_items").update({ times_worn: (items[id]?.times_worn ?? 0) + 1, last_worn: date }).eq("id", id),
    ));
    setWorn(idx);
  }

  const w = days?.[day];
  const closetCount = Object.keys(items).length;

  return (
    <>
      <Eyebrow>Getting dressed</Eyebrow>
      <h1 className="mb-6 font-display text-3xl">What to wear</h1>

      {/* Weather */}
      <section className="mb-5 rounded-xl2 border border-line bg-paper-raised p-5 shadow-card">
        {wxState === "loading" && <div className="flex items-center gap-2 text-sm text-ink-muted"><Loader2 size={16} className="animate-spin" /> Checking the weather…</div>}

        {(wxState === "need-place" || wxState === "error") && (
          <form onSubmit={usePlace} className="space-y-2">
            <p className="text-sm text-ink-muted">
              {wxState === "error" ? "Weather didn't load." : "Where are you?"} Enter a city or ZIP and I&rsquo;ll remember it.
            </p>
            <div className="flex gap-2">
              <input className={inp} placeholder="e.g. 43215 or Columbus, OH" value={placeInput} onChange={(e) => setPlaceInput(e.target.value)} />
              <button className="rounded-lg bg-ink px-4 text-sm font-medium text-paper">Go</button>
            </div>
          </form>
        )}

        {wxState === "ready" && w && (
          <>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex gap-2">
                {days!.map((dd, i) => <Chip key={dd.date} on={day === i} onClick={() => setDay(i)}>{dd.label}</Chip>)}
              </div>
              <button onClick={() => setWxState("need-place")} className="flex items-center gap-1 text-xs text-ink-muted hover:text-ink">
                <MapPin size={13} /> {place?.name}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <div className="flex items-center gap-3">
                <CloudSun className="text-sky" size={34} />
                <div>
                  <div className="font-display text-3xl leading-none">{w.high_f}° <span className="text-lg text-ink-muted">/ {w.low_f}°</span></div>
                  <div className="text-sm text-ink-muted">{w.summary} · feels like {w.feels_high_f}°</div>
                </div>
              </div>
              <div className="flex gap-4 text-sm text-ink-soft">
                <span className="flex items-center gap-1"><Droplets size={15} className="text-sky" /> {w.precip_chance}%</span>
                <span className="flex items-center gap-1"><Wind size={15} className="text-sky" /> {w.wind_mph} mph</span>
              </div>
            </div>
          </>
        )}
        {wxState === "ready" && place?.name !== "Your location" && (
          <button onClick={() => navigator.geolocation.getCurrentPosition((p) => loadWeather({ name: "Your location", lat: p.coords.latitude, lon: p.coords.longitude }))}
            className="mt-3 flex items-center gap-1 text-xs text-ink-muted hover:text-ink">
            <LocateFixed size={13} /> Use my current location
          </button>
        )}
      </section>

      {/* Event */}
      <section className="mb-5 rounded-xl2 border border-line bg-paper-raised p-5 shadow-card">
        <div className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">What&rsquo;s the occasion?</div>
        <div className="flex flex-wrap gap-2">
          {EVENTS.map((e) => <Chip key={e} tone="rose" on={event === e} onClick={() => setEvent(e)}>{e}</Chip>)}
        </div>
        <input className={`${inp} mt-3`} placeholder="Anything else? e.g. outdoor ceremony, lots of walking, want to wear my green boots"
          value={notes} onChange={(e) => setNotes(e.target.value)} />
        <button onClick={suggest} disabled={busy || closetCount < 2} className={`${btnPrimary} mt-4 w-full`}>
          {busy ? <Loader2 size={17} className="animate-spin" /> : <Sparkles size={17} />}
          {busy ? "Putting outfits together…" : outfits ? "Try different outfits" : "Suggest outfits"}
        </button>
        {closetCount < 2 && (
          <p className="mt-2 text-center text-sm text-ink-muted">
            Add a few pieces first — <Link href="/add" className="text-rose-deep underline underline-offset-2">add to closet</Link>.
          </p>
        )}
      </section>

      {error && <p className="mb-4 rounded-lg bg-ember-tint px-4 py-2.5 text-sm text-ember">{error}</p>}

      {/* Outfits */}
      {outfits && (
        <div className="space-y-4">
          {outfits.map((o, idx) => (
            <article key={idx} className="rounded-xl2 border border-line bg-paper-raised p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-2xl">{o.name}</h2>
                {worn === idx ? (
                  <span className="flex items-center gap-1 rounded-full bg-sage-tint px-2.5 py-1 text-xs font-medium text-sage"><Check size={13} /> Logged</span>
                ) : (
                  <button onClick={() => wearIt(idx)} disabled={worn !== null} className={`${btnGhost} flex-shrink-0 whitespace-nowrap`}><Check size={15} /> I&rsquo;ll wear this</button>
                )}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {o.item_ids.map((id) => {
                  const it = items[id];
                  if (!it) return null;
                  const url = photoUrl(it.image_path);
                  return (
                    <Link key={id} href={`/closet/${id}`} className="block">
                      <div className="aspect-[4/5] overflow-hidden rounded-lg border border-line bg-paper-sunk">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {url && <img src={url} alt={it.title} className="h-full w-full object-cover" />}
                      </div>
                      <div className="mt-1 line-clamp-2 text-xs text-ink-soft">{it.title}</div>
                    </Link>
                  );
                })}
              </div>
              <p className="mt-3 text-sm text-ink-soft">{o.why}</p>
              {o.tip && <p className="mt-2 rounded-lg bg-rose-tint px-3 py-2 text-sm text-rose-deep">💡 {o.tip}</p>}
            </article>
          ))}
          <button onClick={suggest} disabled={busy} className={`${btnGhost} mx-auto`}><RefreshCw size={15} /> Show me others</button>
        </div>
      )}
    </>
  );
}
