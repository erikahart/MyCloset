import type { Weather } from "@/types";

// Free Open-Meteo APIs — no key needed, and they allow calls from the browser.

const CODES: Record<number, string> = {
  0: "Clear", 1: "Mostly clear", 2: "Partly cloudy", 3: "Overcast",
  45: "Fog", 48: "Fog", 51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle",
  56: "Freezing drizzle", 57: "Freezing drizzle", 61: "Light rain", 63: "Rain",
  65: "Heavy rain", 66: "Freezing rain", 67: "Freezing rain", 71: "Light snow",
  73: "Snow", 75: "Heavy snow", 77: "Snow grains", 80: "Rain showers",
  81: "Rain showers", 82: "Heavy showers", 85: "Snow showers", 86: "Snow showers",
  95: "Thunderstorms", 96: "Thunderstorms with hail", 99: "Thunderstorms with hail",
};

export type Place = { name: string; lat: number; lon: number };

/** Look up a city or ZIP code. */
export async function geocode(query: string): Promise<Place | null> {
  const q = query.trim();
  if (!q) return null;
  const isZip = /^\d{5}$/.test(q);
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en&format=json${isZip ? "&countryCode=US" : ""}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const json = await res.json();
  const r = json?.results?.[0];
  if (!r) return null;
  const name = [r.name, r.admin1].filter(Boolean).join(", ");
  return { name, lat: r.latitude, lon: r.longitude };
}

/** Two-day forecast (today + tomorrow) in °F / mph. */
export async function forecast(place: Place): Promise<Weather[]> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,precipitation_probability_max,wind_speed_10m_max` +
    `&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&forecast_days=2`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Weather is unavailable right now.");
  const d = (await res.json()).daily;
  return [0, 1].map((i) => ({
    place: place.name,
    date: d.time[i],
    label: i === 0 ? "Today" : "Tomorrow",
    high_f: Math.round(d.temperature_2m_max[i]),
    low_f: Math.round(d.temperature_2m_min[i]),
    feels_high_f: Math.round(d.apparent_temperature_max[i]),
    precip_chance: Math.round(d.precipitation_probability_max[i] ?? 0),
    wind_mph: Math.round(d.wind_speed_10m_max[i]),
    summary: CODES[d.weather_code[i]] ?? "Mixed",
  }));
}
