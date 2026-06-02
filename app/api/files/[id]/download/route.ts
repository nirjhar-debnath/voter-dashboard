import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { VOTER_COLUMNS } from "@/lib/types";
import { estimateReligion } from "@/lib/religion";

export const runtime = "nodejs";

function csvCell(v: unknown): string {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const file = db.prepare(`SELECT original_name FROM files WHERE id=?`).get(id) as { original_name: string } | undefined;
  const rows = db.prepare(`
    SELECT page_no AS page, serial_no, voter_id, name_hi, name_en, relation_type,
      relative_name_hi, relative_name_en, house_no, age, gender
    FROM voters WHERE file_id=?
    ORDER BY page_no, CAST(serial_no AS INTEGER)
  `).all(id) as Record<string, unknown>[];

  for (const r of rows) {
    r.religion = estimateReligion(String(r.name_en ?? ""), String(r.relative_name_en ?? "")).religion;
  }

  const header = VOTER_COLUMNS.join(",");
  const body = rows.map((r) => VOTER_COLUMNS.map((c) => csvCell(r[c])).join(",")).join("\n");
  const csv = "﻿" + header + "\n" + body + "\n";
  const name = (file?.original_name ?? "voters").replace(/\.pdf$/i, "") + ".csv";

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
    },
  });
}
