import type { RollMeta } from "./gemini";

function s(meta: RollMeta, key: string): string {
  const v = meta[key];
  return typeof v === "string" ? v.trim() : "";
}

export function buildQueries(meta: RollMeta): string[] {
  const state = s(meta, "state");
  const district = s(meta, "district");
  const place = s(meta, "village_or_town") || s(meta, "panchayat") || s(meta, "post_office");
  const tehsil = s(meta, "tehsil") || s(meta, "block");
  const pin = s(meta, "pincode");
  const tail = [district, state, "India"].filter(Boolean).join(", ");
  const q: string[] = [];
  if (place) q.push([place, tail].filter(Boolean).join(", "));
  if (tehsil && tehsil !== place) q.push([tehsil, tail].filter(Boolean).join(", "));
  if (pin) q.push(`${pin}, India`);
  if (district) q.push([district, state, "India"].filter(Boolean).join(", "));
  return [...new Set(q)].filter(Boolean);
}

export async function geocode(meta: RollMeta): Promise<{ lat: number; lng: number; label: string } | null> {
  for (const q of buildQueries(meta)) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, { headers: { "User-Agent": "VoterVision/0.1 (local dashboard)" } });
      if (!res.ok) continue;
      const arr = (await res.json()) as { lat: string; lon: string }[];
      if (arr.length > 0) {
        return { lat: parseFloat(arr[0].lat), lng: parseFloat(arr[0].lon), label: q };
      }
    } catch {
      // try next query
    }
    await new Promise((r) => setTimeout(r, 1100)); // Nominatim: <=1 req/sec
  }
  return null;
}
