import fs from "node:fs";
import path from "node:path";
import { db, UPLOAD_DIR } from "./db";
import { splitToBase64 } from "./pdf";
import { extractPage, extractMetadata, getApiKeys, type RollMeta } from "./gemini";
import { geocode } from "./geocode";
import type { Voter } from "./types";

const CONCURRENCY = 5;

const g = globalThis as unknown as { __running?: Set<string>; __cancelled?: Set<string> };
const running = g.__running ?? (g.__running = new Set<string>());
const cancelled = g.__cancelled ?? (g.__cancelled = new Set<string>());

export function cancelFile(fileId: string) {
  cancelled.add(fileId);
}

const insertVoter = db.prepare(`
  INSERT INTO voters (file_id, page_no, serial_no, voter_id, name_hi, name_en,
    relation_type, relative_name_hi, relative_name_en, house_no, age, gender)
  VALUES (@file_id, @page_no, @serial_no, @voter_id, @name_hi, @name_en,
    @relation_type, @relative_name_hi, @relative_name_en, @house_no, @age, @gender)
`);
const clearPageVoters = db.prepare(`DELETE FROM voters WHERE file_id = ? AND page_no = ?`);
const setPage = db.prepare(`UPDATE pages SET status=?, voter_count=?, error=? WHERE file_id=? AND page_no=?`);
const touchFile = db.prepare(`UPDATE files SET status=?, error=?, updated_at=? WHERE id=?`);

function rollup(fileId: string) {
  const rows = db.prepare(`SELECT status FROM pages WHERE file_id=?`).all(fileId) as { status: string }[];
  const total = rows.length;
  const done = rows.filter((r) => r.status === "done").length;
  const err = rows.filter((r) => r.status === "error").length;
  const pending = rows.filter((r) => r.status === "pending" || r.status === "processing").length;
  let status: string;
  if (pending > 0) status = "processing";
  else if (err > 0 && done + err === total) status = "partial";
  else if (err === 0) status = "done";
  else status = "partial";
  touchFile.run(status, null, Date.now(), fileId);
}

async function pool<T>(items: T[], worker: (t: T) => Promise<void>) {
  const queue = [...items];
  const runners = Array.from({ length: Math.min(CONCURRENCY, queue.length || 1) }, async () => {
    while (queue.length) {
      const item = queue.shift();
      if (item === undefined) break;
      await worker(item);
    }
  });
  await Promise.all(runners);
}

export function startProcessing(fileId: string) {
  if (running.has(fileId)) return;
  running.add(fileId);
  void run(fileId).finally(() => running.delete(fileId));
}

async function run(fileId: string) {
  const file = db.prepare(`SELECT * FROM files WHERE id=?`).get(fileId) as
    | { model: string; original_name: string }
    | undefined;
  if (!file) return;

  const pdfPath = path.join(UPLOAD_DIR, `${fileId}.pdf`);
  const buf = fs.readFileSync(pdfPath);

  let pagesB64: string[];
  try {
    pagesB64 = await splitToBase64(buf);
  } catch (e) {
    touchFile.run("error", `PDF split failed: ${String(e)}`, Date.now(), fileId);
    return;
  }

  const keys = getApiKeys();
  void ensureMetadata(fileId, file.model, keys, pagesB64);

  const todo = (
    db.prepare(`SELECT page_no FROM pages WHERE file_id=? AND status IN ('pending','processing','error')`).all(fileId) as
    { page_no: number }[]
  ).map((r) => r.page_no);

  if (todo.length === 0) {
    rollup(fileId);
    return;
  }

  touchFile.run("processing", null, Date.now(), fileId);

  await pool(todo, async (pageNo) => {
    if (cancelled.has(fileId)) return;
    setPage.run("processing", 0, null, fileId, pageNo);
    try {
      const voters: Voter[] = await extractPage(keys, file.model, pagesB64[pageNo - 1]);
      if (cancelled.has(fileId)) return;
      const tx = db.transaction(() => {
        clearPageVoters.run(fileId, pageNo);
        for (const v of voters) {
          insertVoter.run({
            file_id: fileId,
            page_no: pageNo,
            serial_no: v.serial_no ?? "",
            voter_id: v.voter_id ?? "",
            name_hi: v.name_hi ?? "",
            name_en: v.name_en ?? "",
            relation_type: v.relation_type ?? "",
            relative_name_hi: v.relative_name_hi ?? "",
            relative_name_en: v.relative_name_en ?? "",
            house_no: v.house_no ?? "",
            age: v.age ?? "",
            gender: v.gender ?? "",
          });
        }
        setPage.run("done", voters.length, null, fileId, pageNo);
      });
      tx();
    } catch (e) {
      setPage.run("error", 0, String(e).slice(0, 300), fileId, pageNo);
    }
    rollup(fileId);
  });

  rollup(fileId);
}

const str = (m: RollMeta, k: string) => (typeof m[k] === "string" ? (m[k] as string) : "");

async function ensureMetadata(fileId: string, model: string, keys: string[], pagesB64: string[]) {
  const existing = db.prepare(`SELECT lat FROM file_meta WHERE file_id=?`).get(fileId) as { lat: number | null } | undefined;
  if (existing && existing.lat != null) return;
  try {
    const cover = pagesB64.slice(0, Math.min(2, pagesB64.length));
    const meta = await extractMetadata(keys, model, cover);
    const ac = [str(meta, "assembly_constituency_no"), str(meta, "assembly_constituency_name")]
      .filter(Boolean).join(" - ");
    db.prepare(`INSERT OR REPLACE INTO file_meta
      (file_id, meta_json, state, district, ac_name, polling_station, lat, lng, geo_label)
      VALUES (?,?,?,?,?,?,?,?,?)`).run(
      fileId, JSON.stringify(meta), str(meta, "state"), str(meta, "district"),
      ac, str(meta, "polling_station_name"), null, null, null
    );
    const geo = await geocode(meta);
    if (geo) {
      db.prepare(`UPDATE file_meta SET lat=?, lng=?, geo_label=? WHERE file_id=?`)
        .run(geo.lat, geo.lng, geo.label, fileId);
    }
  } catch {
    // metadata is best-effort; voter extraction is unaffected
  }
}

export function retryFile(fileId: string) {
  db.prepare(`UPDATE pages SET status='pending', error=NULL WHERE file_id=? AND status='error'`).run(fileId);
  startProcessing(fileId);
}
