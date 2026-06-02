"use client";

import { useRef, useState } from "react";
import { UploadCloud, Loader2 } from "lucide-react";

const MODELS = ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-flash-latest"];

export function UploadZone({ onUploaded, disabled }: { onUploaded: () => void; disabled?: boolean }) {
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [model, setModel] = useState(MODELS[0]);
  const [err, setErr] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setBusy(true);
    setErr(null);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("model", model);
        const res = await fetch("/api/files", { method: "POST", body: fd });
        if (!res.ok) {
          const j = await res.json().catch(() => ({}));
          throw new Error(j.error || `Upload failed (${res.status})`);
        }
      }
      onUploaded();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); if (!disabled) upload(e.dataTransfer.files); }}
        onClick={() => !disabled && inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition
          ${drag ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10" : "border-slate-300 bg-white hover:border-brand-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"}
          ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
      >
        {busy ? (
          <Loader2 className="mb-2 h-7 w-7 animate-spin text-brand-600" />
        ) : (
          <UploadCloud className="mb-2 h-7 w-7 text-brand-600" />
        )}
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
          {busy ? "Uploading…" : "Drop PDF here or click to upload"}
        </p>
        <p className="mt-0.5 text-xs text-slate-400">Hindi electoral-roll PDFs · any page count</p>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          multiple
          className="hidden"
          onChange={(e) => upload(e.target.files)}
        />
      </div>

      <div className="flex items-center gap-2">
        <label className="text-xs text-slate-500 dark:text-slate-400">Model</label>
        <select
          value={model}
          onChange={(e) => setModel(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-700 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          {MODELS.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>
      {err && <p className="text-xs text-rose-600">{err}</p>}
    </div>
  );
}
