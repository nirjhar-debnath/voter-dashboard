"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { Voter } from "@/lib/types";
import { RELIGION_CHIP } from "./Analytics";
import { RELIGIONS, type Religion } from "@/lib/religion";

const HEADERS: { key: keyof Voter; label: string; deva?: boolean }[] = [
  { key: "page", label: "Pg" },
  { key: "serial_no", label: "S.No" },
  { key: "voter_id", label: "Voter ID" },
  { key: "name_hi", label: "Name (Hindi)", deva: true },
  { key: "name_en", label: "Name (English)" },
  { key: "relation_type", label: "Relation" },
  { key: "relative_name_hi", label: "Relative (Hindi)", deva: true },
  { key: "relative_name_en", label: "Relative (English)" },
  { key: "house_no", label: "House" },
  { key: "age", label: "Age" },
  { key: "gender", label: "Gender" },
  { key: "religion", label: "Est. religion" },
];

const GENDER_CLS: Record<string, string> = {
  Male: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  Female: "bg-pink-50 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300",
};

export function VoterTable({ voters }: { voters: Voter[] }) {
  const [q, setQ] = useState("");
  const [gender, setGender] = useState("All");
  const [religion, setReligion] = useState<string>("All");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return voters.filter((v) => {
      if (gender !== "All" && v.gender !== gender) return false;
      if (religion !== "All" && v.religion !== religion) return false;
      if (!needle) return true;
      return [v.name_hi, v.name_en, v.relative_name_hi, v.relative_name_en, v.voter_id, v.serial_no]
        .some((f) => (f ?? "").toLowerCase().includes(needle));
    });
  }, [voters, q, gender, religion]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-5 py-3 dark:border-slate-800">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, voter ID, relative…"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>
        <div className="flex gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {["All", "Male", "Female"].map((g) => (
            <button
              key={g}
              onClick={() => setGender(g)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                gender === g
                  ? "bg-white text-slate-900 shadow-sm dark:bg-slate-600 dark:text-white"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              {g}
            </button>
          ))}
        </div>
        <select
          value={religion}
          onChange={(e) => setReligion(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-700 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <option value="All">All religions</option>
          {RELIGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <span className="text-xs text-slate-500 dark:text-slate-400">{filtered.length.toLocaleString()} shown</span>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <tr>
              {HEADERS.map((h) => (
                <th key={h.key} className="whitespace-nowrap border-b border-slate-200 px-3 py-2.5 dark:border-slate-700">{h.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((v, i) => (
              <tr key={i} className="border-b border-slate-100 hover:bg-brand-50/40 dark:border-slate-800 dark:hover:bg-slate-800/50">
                {HEADERS.map((h) => {
                  const val = (v[h.key] ?? "") as string | number;
                  if (h.key === "gender") {
                    return (
                      <td key={h.key} className="px-3 py-2">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${GENDER_CLS[val as string] ?? "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"}`}>
                          {val || "—"}
                        </span>
                      </td>
                    );
                  }
                  if (h.key === "religion") {
                    const r = (val as Religion) || "Unknown";
                    return (
                      <td key={h.key} className="px-3 py-2">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${RELIGION_CHIP[r] ?? RELIGION_CHIP.Unknown}`} title={`confidence: ${v.religion_conf ?? "n/a"}`}>
                          {val || "—"}
                        </span>
                      </td>
                    );
                  }
                  return (
                    <td key={h.key} className={`whitespace-nowrap px-3 py-2 text-slate-700 dark:text-slate-300 ${h.deva ? "deva text-[15px]" : ""}`}>
                      {val === "" ? <span className="text-slate-300 dark:text-slate-600">—</span> : val}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="py-16 text-center text-sm text-slate-400">No voters match your filters.</div>
        )}
      </div>
    </div>
  );
}
