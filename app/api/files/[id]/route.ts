import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { db, UPLOAD_DIR } from "@/lib/db";
import { cancelFile } from "@/lib/jobs";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const file = db.prepare(`SELECT * FROM files WHERE id=?`).get(id);
  if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const pages = db.prepare(`SELECT page_no, status, voter_count, error FROM pages WHERE file_id=? ORDER BY page_no`).all(id);
  return NextResponse.json({ file, pages });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  cancelFile(id);
  const tx = db.transaction(() => {
    db.prepare(`DELETE FROM voters WHERE file_id=?`).run(id);
    db.prepare(`DELETE FROM pages WHERE file_id=?`).run(id);
    db.prepare(`DELETE FROM file_meta WHERE file_id=?`).run(id);
    db.prepare(`DELETE FROM files WHERE id=?`).run(id);
    db.prepare(`DELETE FROM voters WHERE file_id NOT IN (SELECT id FROM files)`).run();
  });
  tx();
  const p = path.join(UPLOAD_DIR, `${id}.pdf`);
  if (fs.existsSync(p)) fs.unlinkSync(p);
  return NextResponse.json({ ok: true });
}
