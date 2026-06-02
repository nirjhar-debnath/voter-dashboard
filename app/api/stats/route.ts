import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { AGE_BUCKETS, bucketizeAges } from "@/lib/ages";
import { estimateReligion, RELIGIONS } from "@/lib/religion";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const fileId = req.nextUrl.searchParams.get("file");
  const rows = (
    fileId
      ? db.prepare(`SELECT age, gender, name_en, relative_name_en FROM voters WHERE file_id=?`).all(fileId)
      : db.prepare(`SELECT age, gender, name_en, relative_name_en FROM voters WHERE file_id IN (SELECT id FROM files)`).all()
  ) as { age: string; gender: string; name_en: string; relative_name_en: string }[];

  const ages = bucketizeAges(rows.map((r) => r.age));
  const male = bucketizeAges(rows.filter((r) => r.gender === "Male").map((r) => r.age));
  const female = bucketizeAges(rows.filter((r) => r.gender === "Female").map((r) => r.age));

  const religion = Object.fromEntries(RELIGIONS.map((r) => [r, 0])) as Record<string, number>;
  for (const r of rows) religion[estimateReligion(r.name_en, r.relative_name_en).religion]++;

  return NextResponse.json({ buckets: AGE_BUCKETS, ages, male, female, religion, total: rows.length });
}
