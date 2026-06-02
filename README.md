# VoterVision — Electoral Roll Extractor

A local-first SaaS dashboard that extracts structured voter data from Hindi electoral-roll PDFs
using the Gemini document API. Upload any PDF, watch it process page-by-page, search/filter the
results, retry failed pages, and export to CSV.

## Stack
Next.js 15 (App Router) · TypeScript · Tailwind · better-sqlite3 · @google/genai · pdf-lib

## Run locally
```
cd voter-dashboard
npm install
# .env.local already holds GEMINI_API_KEY — add more keys comma-separated to dodge rate limits:
#   GEMINI_API_KEY=key1,key2,key3
npm run dev
```
Open http://localhost:3000

## How it works
- Upload splits the PDF per page (pdf-lib) and stores it under `data/uploads/`.
- A background pool sends each page to Gemini as inline data with a strict JSON schema
  (5 pages concurrently). Multiple API keys are rotated round-robin to survive 503/429 spikes.
- Everything persists in SQLite (`data/voters.db`), so progress survives restarts and
  retries are page-level — only failed pages re-run.

## Features
- Drag-and-drop multi-file upload, model selector (flash / pro)
- Live progress bars and per-file status (queued / processing / done / partial / error)
- Searchable, filterable voter table (Hindi + English, all fields)
- One-click retry of failed pages, CSV export (UTF-8 BOM, Excel-ready), delete
- **Map & Analytics view** — each roll's cover-page metadata (state, district, assembly
  constituency, polling station, pincode) is extracted and geocoded via OpenStreetMap
  Nominatim (free, no key). Files plot as markers sized by voter count, with gender split
  and coverage aggregates across all uploaded rolls.

## Deploy (Render, free)

The app is a long-running Node server (SQLite + local PDF storage + in-process jobs), so it
needs a container host, not serverless. A `Dockerfile` (standalone build) and `render.yaml` are included.

1. Push this folder to a GitHub repo.
2. Render → **New → Blueprint**, point it at the repo. It reads `render.yaml`.
3. Set the **`GEMINI_API_KEY`** env var (comma-separate multiple keys to dodge rate limits).
4. Deploy. App serves on the Render URL.

**Data persistence:** the free plan has no persistent disk, so `data/` (DB + uploaded PDFs)
resets on each redeploy (it survives normal sleep/wake). To keep data, switch to a paid plan and
uncomment the `disk:` block in `render.yaml` (mounts at `/data`, which `DATA_DIR` already points to).

Any other container host works too: `docker build -t voter-dashboard . && docker run -p 3000:3000 -e GEMINI_API_KEY=... -v $(pwd)/data:/data voter-dashboard`.

### Env vars
- `GEMINI_API_KEY` (required) — one key or comma-separated list
- `DATA_DIR` (optional) — where DB + PDFs live; defaults to `./data`, set to a mounted volume in prod

> Note: the deployed app is public with no authentication and stores voter PII + name-based
> religion estimates. Anyone with the URL can upload and view data and consume the Gemini quota.

## Future hardening
For heavy production use, swap better-sqlite3 + local disk for Postgres + object storage and move
page processing to a real queue (the job model is already page-granular).
