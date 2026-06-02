import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const g = globalThis as unknown as { __voterDb?: Database.Database };

function init(): Database.Database {
  const db = new Database(path.join(DATA_DIR, "voters.db"));
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY,
      original_name TEXT NOT NULL,
      page_count INTEGER NOT NULL,
      status TEXT NOT NULL,
      model TEXT NOT NULL,
      error TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS pages (
      file_id TEXT NOT NULL,
      page_no INTEGER NOT NULL,
      status TEXT NOT NULL,
      voter_count INTEGER NOT NULL DEFAULT 0,
      error TEXT,
      PRIMARY KEY (file_id, page_no)
    );
    CREATE TABLE IF NOT EXISTS voters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      file_id TEXT NOT NULL,
      page_no INTEGER NOT NULL,
      serial_no TEXT, voter_id TEXT,
      name_hi TEXT, name_en TEXT,
      relation_type TEXT, relative_name_hi TEXT, relative_name_en TEXT,
      house_no TEXT, age TEXT, gender TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_voters_file ON voters(file_id);
    CREATE INDEX IF NOT EXISTS idx_pages_file ON pages(file_id);
    CREATE TABLE IF NOT EXISTS file_meta (
      file_id TEXT PRIMARY KEY,
      meta_json TEXT,
      state TEXT, district TEXT, ac_name TEXT, polling_station TEXT,
      lat REAL, lng REAL, geo_label TEXT
    );
  `);
  return db;
}

export const db = g.__voterDb ?? (g.__voterDb = init());
