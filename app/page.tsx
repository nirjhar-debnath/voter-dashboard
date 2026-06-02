"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  FileText, Trash2, RefreshCw, Download, Users, AlertTriangle, ScanText, KeyRound, Map as MapIcon, Table2, MapPin, Menu,
} from "lucide-react";
import { UploadZone } from "@/components/UploadZone";
import { StatusBadge } from "@/components/StatusBadge";
import { VoterTable } from "@/components/VoterTable";
import { AgeHistogram, GenderBar, ReligionBreakdown } from "@/components/Analytics";
import { ThemeToggle } from "@/components/ThemeToggle";
import { bucketizeAges } from "@/lib/ages";
import { RELIGIONS, type Religion } from "@/lib/religion";
import type { Voter } from "@/lib/types";

const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-sm text-slate-400">Loading map…</div>,
});

interface FileItem {
  id: string;
  original_name: string;
  page_count: number;
  status: string;
  model: string;
  total_voters: number;
  pages_done: number;
  pages_error: number;
  male: number;
  female: number;
  state: string | null;
  district: string | null;
  ac_name: string | null;
  polling_station: string | null;
  lat: number | null;
  lng: number | null;
}

const CARD = "rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900";

export default function Home() {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [hasKey, setHasKey] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<"records" | "map">("records");
  const [sidebarOpen, setSidebarOpen] = useState(() => (typeof window !== "undefined" ? window.innerWidth >= 1024 : true));
  const [voters, setVoters] = useState<Voter[]>([]);
  const [loadingVoters, setLoadingVoters] = useState(false);
  const selectedRef = useRef<string | null>(null);
  selectedRef.current = selected;

  const loadFiles = useCallback(async () => {
    const res = await fetch("/api/files");
    const j = await res.json();
    setFiles(j.files);
    setHasKey(j.hasKey);
    setSelected((cur) => cur ?? (j.files[0]?.id ?? null));
  }, []);

  const loadVoters = useCallback(async (id: string) => {
    setLoadingVoters(true);
    const res = await fetch(`/api/files/${id}/voters`);
    const j = await res.json();
    if (selectedRef.current === id) setVoters(j.voters);
    setLoadingVoters(false);
  }, []);

  useEffect(() => { loadFiles(); }, [loadFiles]);

  useEffect(() => {
    const anyActive = files.some((f) => f.status === "processing" || f.status === "queued");
    if (!anyActive) return;
    const t = setInterval(() => {
      loadFiles();
      if (selectedRef.current) loadVoters(selectedRef.current);
    }, 2000);
    return () => clearInterval(t);
  }, [files, loadFiles, loadVoters]);

  useEffect(() => { if (selected) loadVoters(selected); }, [selected, loadVoters]);

  const current = files.find((f) => f.id === selected) ?? null;
  const ageCounts = useMemo(() => bucketizeAges(voters.map((v) => v.age ?? "")), [voters]);
  const religionCounts = useMemo(() => {
    const c = Object.fromEntries(RELIGIONS.map((r) => [r, 0])) as Record<Religion, number>;
    for (const v of voters) {
      const r = (v.religion as Religion) || "Unknown";
      if (r in c) c[r]++;
    }
    return c;
  }, [voters]);

  function selectFile(id: string) {
    setSelected(id);
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches) setSidebarOpen(false);
  }

  async function retry(id: string) {
    await fetch(`/api/files/${id}/retry`, { method: "POST" });
    loadFiles();
  }
  async function remove(id: string) {
    if (!confirm("Delete this file and its extracted data?")) return;
    await fetch(`/api/files/${id}`, { method: "DELETE" });
    if (selected === id) { setSelected(null); setVoters([]); }
    loadFiles();
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-30 bg-black/40 lg:hidden" aria-hidden />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[300px] shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-200 dark:border-slate-800 dark:bg-slate-900 lg:static lg:z-auto lg:transition-[width] ${
          sidebarOpen
            ? "translate-x-0 lg:w-[340px]"
            : "-translate-x-full lg:w-0 lg:translate-x-0 lg:overflow-hidden lg:border-r-0"
        }`}
      >
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white">
            <ScanText className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold leading-tight text-slate-900 dark:text-slate-100">VoterVision</h1>
            <p className="text-xs text-slate-400">Electoral Roll Extractor</p>
          </div>
          <div className="ml-auto"><ThemeToggle /></div>
        </div>

        <div className="space-y-3 border-b border-slate-200 p-4 dark:border-slate-800">
          {!hasKey && (
            <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0" />
              <span>No <code className="font-mono">GEMINI_API_KEY</code> set. Add it to <code className="font-mono">.env.local</code> and restart.</span>
            </div>
          )}
          <UploadZone onUploaded={loadFiles} disabled={!hasKey} />
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Files ({files.length})
          </p>
          {files.length === 0 && (
            <p className="px-2 py-8 text-center text-sm text-slate-400">No files yet.</p>
          )}
          <div className="space-y-1.5">
            {files.map((f) => {
              const pct = f.page_count ? Math.round(((f.pages_done + f.pages_error) / f.page_count) * 100) : 0;
              const active = f.id === selected;
              return (
                <button
                  key={f.id}
                  onClick={() => selectFile(f.id)}
                  className={`group w-full rounded-xl border p-3 text-left transition ${
                    active
                      ? "border-brand-500 bg-brand-50/60 shadow-sm dark:border-brand-500 dark:bg-brand-500/10"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                      <span className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">{f.original_name}</span>
                    </div>
                    <StatusBadge status={f.status} />
                  </div>
                  <div className="mt-2 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" />{f.total_voters}</span>
                    <span>{f.page_count} pp</span>
                    {f.pages_error > 0 && (
                      <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                        <AlertTriangle className="h-3.5 w-3.5" />{f.pages_error}
                      </span>
                    )}
                  </div>
                  {(f.status === "processing" || f.status === "queued") && (
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex min-w-0 flex-1 flex-col bg-slate-50 dark:bg-slate-950">
        <div className="flex items-center gap-1 border-b border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900 sm:px-4">
          <button
            onClick={() => setSidebarOpen((o) => !o)}
            aria-label="Toggle sidebar"
            className="mr-1 flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <Menu className="h-5 w-5" />
          </button>
          <button
            onClick={() => setView("records")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              view === "records" ? "bg-brand-600 text-white" : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            }`}
          >
            <Table2 className="h-4 w-4" /> Records
          </button>
          <button
            onClick={() => setView("map")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              view === "map" ? "bg-brand-600 text-white" : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            }`}
          >
            <MapIcon className="h-4 w-4" /> Map & Analytics
          </button>
        </div>

        {view === "map" ? (
          <div className="flex-1 p-4">
            {files.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
                <MapPin className="h-8 w-8" />
                <p className="mt-2 text-sm">Upload rolls to see them mapped by location.</p>
              </div>
            ) : (
              <MapView files={files} onSelect={(id) => { setSelected(id); setView("records"); }} />
            )}
          </div>
        ) : !current ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <div className={`flex h-16 w-16 items-center justify-center rounded-2xl ${CARD}`}>
              <ScanText className="h-8 w-8 text-brand-500" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-700 dark:text-slate-200">Upload a voter-roll PDF to begin</h2>
            <p className="mt-1 max-w-sm text-sm text-slate-400">
              Drop any Hindi electoral-roll PDF in the sidebar. Each page is extracted into clean, searchable, exportable voter records.
            </p>
          </div>
        ) : (
          <>
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-lg font-semibold text-slate-900 dark:text-slate-100">{current.original_name}</h2>
                  <StatusBadge status={current.status} />
                </div>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                  {current.total_voters.toLocaleString()} voters · {current.page_count} pages ·{" "}
                  {current.pages_done}/{current.page_count} done
                  {current.pages_error > 0 && <span className="text-rose-600 dark:text-rose-400"> · {current.pages_error} failed</span>}
                  <span className="ml-1 text-slate-400">· {current.model}</span>
                </p>
                {(current.polling_station || current.district) && (
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                    <MapPin className="h-3.5 w-3.5" />
                    {[current.polling_station, current.ac_name, current.district, current.state].filter(Boolean).join(" · ")}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {current.pages_error > 0 && (
                  <button
                    onClick={() => retry(current.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-orange-100 px-3 py-2 text-sm font-medium text-orange-700 hover:bg-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:hover:bg-orange-500/25"
                  >
                    <RefreshCw className="h-4 w-4" /> Retry {current.pages_error} failed
                  </button>
                )}
                <a
                  href={`/api/files/${current.id}/download`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700"
                >
                  <Download className="h-4 w-4" /> CSV
                </a>
                <button
                  onClick={() => remove(current.id)}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-300 p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4 lg:overflow-hidden">
              {voters.length > 0 && (
                <div className="grid shrink-0 grid-cols-1 gap-3 lg:grid-cols-3">
                  <div className={`${CARD} p-4`}>
                    <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">Gender split</h3>
                    <GenderBar male={current.male} female={current.female} />
                  </div>
                  <div className={`${CARD} p-4`}>
                    <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">Age distribution</h3>
                    <AgeHistogram counts={ageCounts} />
                  </div>
                  <div className={`${CARD} p-4`}>
                    <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">Estimated religion</h3>
                    <ReligionBreakdown counts={religionCounts} />
                  </div>
                </div>
              )}
              <div className={`flex h-[70vh] shrink-0 flex-col overflow-hidden lg:h-auto lg:min-h-0 lg:shrink lg:flex-1 ${CARD}`}>
                {voters.length === 0 && loadingVoters ? (
                  <div className="flex flex-1 items-center justify-center text-sm text-slate-400">Loading…</div>
                ) : voters.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
                    {current.status === "processing" ? "Extracting voters…" : "No voters extracted yet."}
                  </div>
                ) : (
                  <VoterTable voters={voters} />
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
