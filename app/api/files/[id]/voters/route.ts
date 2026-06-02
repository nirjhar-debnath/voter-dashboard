import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { estimateReligion } from "@/lib/religion";
import type { Voter } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const voters = db.prepare(`
    SELECT page_no AS page, serial_no, voter_id, name_hi, name_en, relation_type,
      relative_name_hi, relative_name_en, house_no, age, gender
    FROM voters WHERE file_id=?
    ORDER BY page_no, CAST(serial_no AS INTEGER)
  `).all(id) as Voter[];
  for (const v of voters) {
    const g = estimateReligion(v.name_en, v.relative_name_en);
    v.religion = g.religion;
    v.religion_conf = g.confidence;
  }
  return NextResponse.json({ voters });
}
