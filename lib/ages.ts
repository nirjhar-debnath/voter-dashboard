export const AGE_BUCKETS = ["18-25", "26-35", "36-45", "46-60", "60+"] as const;
export type AgeBucket = (typeof AGE_BUCKETS)[number];

export function ageBucket(age: number): AgeBucket | null {
  if (!Number.isFinite(age) || age <= 0) return null;
  if (age <= 25) return "18-25";
  if (age <= 35) return "26-35";
  if (age <= 45) return "36-45";
  if (age <= 60) return "46-60";
  return "60+";
}

export function bucketizeAges(ages: (number | string | null)[]): Record<AgeBucket, number> {
  const out = Object.fromEntries(AGE_BUCKETS.map((b) => [b, 0])) as Record<AgeBucket, number>;
  for (const a of ages) {
    const n = typeof a === "number" ? a : parseInt(String(a ?? ""), 10);
    const b = ageBucket(n);
    if (b) out[b]++;
  }
  return out;
}
