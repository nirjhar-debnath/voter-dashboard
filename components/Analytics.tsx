"use client";

import { AGE_BUCKETS, type AgeBucket } from "@/lib/ages";
import { RELIGIONS, type Religion } from "@/lib/religion";

export const RELIGION_COLOR: Record<Religion, string> = {
  Hindu: "bg-amber-500",
  Muslim: "bg-emerald-500",
  Sikh: "bg-sky-500",
  Christian: "bg-violet-500",
  Unknown: "bg-slate-400",
};

export const RELIGION_CHIP: Record<Religion, string> = {
  Hindu: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  Muslim: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  Sikh: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  Christian: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  Unknown: "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300",
};

export function ReligionBreakdown({ counts }: { counts: Record<Religion, number> }) {
  const total = RELIGIONS.reduce((a, r) => a + (counts[r] || 0), 0);
  if (total === 0) return null;
  const present = RELIGIONS.filter((r) => (counts[r] || 0) > 0);
  return (
    <div className="space-y-2">
      <div className="flex h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
        {present.map((r) => (
          <div key={r} className={RELIGION_COLOR[r]} style={{ width: `${((counts[r] || 0) / total) * 100}%` }} title={r} />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1">
        {present.map((r) => {
          const v = counts[r] || 0;
          return (
            <div key={r} className="flex items-center gap-1.5 text-xs">
              <span className={`h-2.5 w-2.5 rounded-sm ${RELIGION_COLOR[r]}`} />
              <span className="text-slate-600 dark:text-slate-300">{r}</span>
              <span className="ml-auto tabular-nums text-slate-500 dark:text-slate-400">
                {v.toLocaleString()} · {Math.round((v / total) * 100)}%
              </span>
            </div>
          );
        })}
      </div>
      <p className="text-[10px] leading-tight text-slate-400 dark:text-slate-500">
        Heuristic estimate from name patterns — meaningful only in aggregate, not for any individual.
      </p>
    </div>
  );
}

export function AgeHistogram({
  counts,
  accent = "bg-brand-500",
}: {
  counts: Record<AgeBucket, number>;
  accent?: string;
}) {
  const total = AGE_BUCKETS.reduce((a, b) => a + (counts[b] || 0), 0);
  const max = Math.max(1, ...AGE_BUCKETS.map((b) => counts[b] || 0));
  return (
    <div className="space-y-1.5">
      {AGE_BUCKETS.map((b) => {
        const v = counts[b] || 0;
        const pct = total ? Math.round((v / total) * 100) : 0;
        return (
          <div key={b} className="flex items-center gap-2 text-xs">
            <span className="w-11 shrink-0 text-slate-500 dark:text-slate-400">{b}</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
              <div className={`h-full rounded-full ${accent} transition-all`} style={{ width: `${(v / max) * 100}%` }} />
            </div>
            <span className="w-16 shrink-0 text-right tabular-nums text-slate-600 dark:text-slate-300">{v.toLocaleString()} · {pct}%</span>
          </div>
        );
      })}
    </div>
  );
}

export function GenderBar({ male, female }: { male: number; female: number }) {
  const total = male + female;
  if (total === 0) return null;
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>♂ {male.toLocaleString()} ({Math.round((male / total) * 100)}%)</span>
        <span>♀ {female.toLocaleString()} ({Math.round((female / total) * 100)}%)</span>
      </div>
      <div className="mt-1 flex h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
        <div className="bg-sky-400" style={{ width: `${(male / total) * 100}%` }} />
        <div className="bg-pink-400" style={{ width: `${(female / total) * 100}%` }} />
      </div>
    </div>
  );
}
