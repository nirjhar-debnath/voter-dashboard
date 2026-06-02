import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { db, UPLOAD_DIR } from "@/lib/db";
import { pageCount } from "@/lib/pdf";
import { DEFAULT_MODEL, getApiKeys } from "@/lib/gemini";
import { startProcessing } from "@/lib/jobs";

export const runtime = "nodejs";

function listFiles() {
  return db.prepare(`
    SELECT f.*,
      COALESCE((SELECT SUM(voter_count) FROM pages p WHERE p.file_id=f.id),0) AS total_voters,
      (SELECT COUNT(*) FROM pages p WHERE p.file_id=f.id AND p.status='done') AS pages_done,
      (SELECT COUNT(*) FROM pages p WHERE p.file_id=f.id AND p.status='error') AS pages_error,
      (SELECT COUNT(*) FROM voters v WHERE v.file_id=f.id AND v.gender='Male') AS male,
      (SELECT COUNT(*) FROM voters v WHERE v.file_id=f.id AND v.gender='Female') AS female,
      m.state, m.district, m.ac_name, m.polling_station, m.lat, m.lng, m.geo_label
    FROM files f LEFT JOIN file_meta m ON m.file_id=f.id
    ORDER BY f.created_at DESC
  `).all();
}

export async function GET() {
  return NextResponse.json({ files: listFiles(), hasKey: getApiKeys().length > 0 });
}

export async function POST(req: NextRequest) {
  if (getApiKeys().length === 0) {
    return NextResponse.json({ error: "GEMINI_API_KEY not configured on server" }, { status: 400 });
  }
  const form = await req.formData();
  const file = form.get("file") as File | null;
  const model = (form.get("model") as string) || DEFAULT_MODEL;
  if (!file) return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    return NextResponse.json({ error: "Only PDF files are supported" }, { status: 400 });
  }

  const buf = Buffer.from(await file.arrayBuffer());
  let pages: number;
  try {
    pages = await pageCount(buf);
  } catch {
    return NextResponse.json({ error: "Could not read PDF" }, { status: 400 });
  }

  const id = crypto.randomUUID();
  fs.writeFileSync(path.join(UPLOAD_DIR, `${id}.pdf`), buf);
  const now = Date.now();

  const tx = db.transaction(() => {
    db.prepare(`INSERT INTO files (id, original_name, page_count, status, model, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?)`).run(id, file.name, pages, "queued", model, now, now);
    const ins = db.prepare(`INSERT INTO pages (file_id, page_no, status) VALUES (?,?, 'pending')`);
    for (let p = 1; p <= pages; p++) ins.run(id, p);
  });
  tx();

  startProcessing(id);
  return NextResponse.json({ id });
}
