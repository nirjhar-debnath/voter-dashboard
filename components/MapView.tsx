"use client";

import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Users, MapPin, Building2, Layers } from "lucide-react";
import { AgeHistogram, GenderBar, ReligionBreakdown } from "./Analytics";
import { type AgeBucket } from "@/lib/ages";
import { type Religion } from "@/lib/religion";

export interface MapFile {
  id: string;
  original_name: string;
  total_voters: number;
  male: number;
  female: number;
  state: string | null;
  district: string | null;
  ac_name: string | null;
  polling_station: string | null;
  lat: number | null;
  lng: number | null;
}

interface District {
  district: string;
  state: string | null;
  files: number;
  voters: number;
  male: number;
  female: number;
  lat: number;
  lng: number;
}

function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) map.setView(points[0], 11);
    else map.fitBounds(L.latLngBounds(points), { padding: [60, 60] });
  }, [map, points]);
  return null;
}

const radiusFor = (v: number, scale = 1.4) => Math.max(9, Math.min(46, Math.sqrt(v) * scale));

const CARD = "pointer-events-auto rounded-xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95";

export default function MapView({ files, onSelect }: { files: MapFile[]; onSelect: (id: string) => void }) {
  const [mode, setMode] = useState<"stations" | "districts">("stations");
  const [ages, setAges] = useState<Record<AgeBucket, number> | null>(null);
  const [religion, setReligion] = useState<Record<Religion, number> | null>(null);

  useEffect(() => {
    fetch("/api/stats")
      .then((r) => r.json())
      .then((j) => { setAges(j.ages); setReligion(j.religion); })
      .catch(() => {});
  }, [files]);

  const geo = useMemo(() => files.filter((f) => f.lat != null && f.lng != null), [files]);

  const districts = useMemo<District[]>(() => {
    const m = new Map<string, District>();
    for (const f of geo) {
      const key = f.district || "Unknown";
      const d = m.get(key) ?? { district: key, state: f.state, files: 0, voters: 0, male: 0, female: 0, lat: 0, lng: 0 };
      d.files++; d.voters += f.total_voters; d.male += f.male || 0; d.female += f.female || 0;
      d.lat += f.lat!; d.lng += f.lng!;
      m.set(key, d);
    }
    return [...m.values()].map((d) => ({ ...d, lat: d.lat / d.files, lng: d.lng / d.files }))
      .sort((a, b) => b.voters - a.voters);
  }, [geo]);

  const points = useMemo<[number, number][]>(
    () => (mode === "districts" ? districts.map((d) => [d.lat, d.lng]) : geo.map((f) => [f.lat!, f.lng!])),
    [mode, districts, geo]
  );

  const agg = useMemo(() => {
    const total = files.reduce((a, f) => a + f.total_voters, 0);
    const male = files.reduce((a, f) => a + (f.male || 0), 0);
    const female = files.reduce((a, f) => a + (f.female || 0), 0);
    return { total, male, female, districts: new Set(files.map((f) => f.district).filter(Boolean)).size };
  }, [files]);

  const pending = files.length - geo.length;
  const maxDistVoters = Math.max(1, ...districts.map((d) => d.voters));

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-slate-200">
      <MapContainer center={[22.5, 79]} zoom={5} className="h-full w-full" scrollWheelZoom>
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <FitBounds points={points} />

        {mode === "stations" && geo.map((f) => {
          const pctF = f.total_voters ? Math.round((f.female / f.total_voters) * 100) : 0;
          return (
            <CircleMarker key={f.id} center={[f.lat!, f.lng!]} radius={radiusFor(f.total_voters)}
              pathOptions={{ color: "#4f46e5", fillColor: "#6366f1", fillOpacity: 0.55, weight: 2 }}
              eventHandlers={{ click: () => onSelect(f.id) }}>
              <Popup>
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-slate-900">{f.polling_station || f.original_name}</p>
                  {f.ac_name && <p className="text-slate-500">AC: {f.ac_name}</p>}
                  <p className="text-slate-500">{[f.district, f.state].filter(Boolean).join(", ")}</p>
                  <p className="pt-1 font-medium text-slate-800">{f.total_voters.toLocaleString()} voters</p>
                  <p className="text-xs text-slate-500">♂ {f.male} · ♀ {f.female} ({pctF}% female)</p>
                  <button onClick={() => onSelect(f.id)} className="mt-1 rounded bg-indigo-600 px-2 py-1 text-xs font-medium text-white">
                    Open records →
                  </button>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}

        {mode === "districts" && districts.map((d) => {
          const pctF = d.voters ? Math.round((d.female / d.voters) * 100) : 0;
          return (
            <CircleMarker key={d.district} center={[d.lat, d.lng]} radius={radiusFor(d.voters, 1.1)}
              pathOptions={{ color: "#0d9488", fillColor: "#14b8a6", fillOpacity: 0.5, weight: 2 }}>
              <Popup>
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-slate-900">{d.district}</p>
                  <p className="text-slate-500">{d.state}</p>
                  <p className="pt-1 font-medium text-slate-800">{d.voters.toLocaleString()} voters · {d.files} roll{d.files > 1 ? "s" : ""}</p>
                  <p className="text-xs text-slate-500">♂ {d.male} · ♀ {d.female} ({pctF}% female)</p>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      {/* Analytics overlay */}
      <div className="pointer-events-none absolute inset-y-4 left-4 z-[1000] flex w-[60vw] max-w-[260px] flex-col gap-3 overflow-y-auto pr-1 sm:w-72 sm:max-w-none">
        <div className={CARD}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Coverage</h3>
            <div className="flex gap-0.5 rounded-lg bg-slate-100 p-0.5 text-xs dark:bg-slate-800">
              {(["stations", "districts"] as const).map((m) => (
                <button key={m} onClick={() => setMode(m)}
                  className={`rounded-md px-2 py-1 font-medium capitalize transition ${mode === m ? "bg-white text-slate-900 shadow-sm dark:bg-slate-600 dark:text-white" : "text-slate-500 dark:text-slate-400"}`}>
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Stat icon={<MapPin className="h-4 w-4" />} label="Locations" value={geo.length} />
            <Stat icon={<Building2 className="h-4 w-4" />} label="Districts" value={agg.districts} />
            <Stat icon={<Users className="h-4 w-4" />} label="Voters" value={agg.total.toLocaleString()} />
            <Stat icon={<Layers className="h-4 w-4" />} label="Files" value={files.length} />
          </div>
          <div className="mt-3"><GenderBar male={agg.male} female={agg.female} /></div>
        </div>

        {ages && agg.total > 0 && (
          <div className={CARD}>
            <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">Age distribution</h3>
            <AgeHistogram counts={ages} />
          </div>
        )}

        {religion && agg.total > 0 && (
          <div className={CARD}>
            <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">Estimated religion</h3>
            <ReligionBreakdown counts={religion} />
          </div>
        )}

        {districts.length > 0 && (
          <div className={CARD}>
            <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">By district</h3>
            <div className="space-y-2">
              {districts.map((d) => (
                <div key={d.district} className="text-xs">
                  <div className="flex justify-between">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{d.district}</span>
                    <span className="tabular-nums text-slate-500 dark:text-slate-400">{d.voters.toLocaleString()}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                    <div className="h-full rounded-full bg-teal-500" style={{ width: `${(d.voters / maxDistVoters) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {pending > 0 && (
          <div className="pointer-events-auto rounded-lg border border-amber-200 bg-amber-50/95 p-2.5 text-xs text-amber-700 shadow dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
            {pending} file{pending > 1 ? "s" : ""} not yet placed (still processing or address not geocoded).
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-1 text-slate-400">{icon}<span className="text-xs">{label}</span></div>
      <div className="text-lg font-bold text-slate-900 dark:text-slate-100">{value}</div>
    </div>
  );
}
