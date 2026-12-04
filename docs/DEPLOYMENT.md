# REDDEx Pulse — Setup & Deployment Guide

## 1. Local Development Setup

### Prerequisites
- Node.js 22+ (tested on Node 24)
- `pnpm` 10+
- PostgreSQL 14+ running locally (or a Supabase Postgres connection string)

### Steps

```bash
# 1. Install dependencies
pnpm install

# 2. Configure environment variables
cp .env.example .env.local
# Edit .env.local with your local DATABASE_URL and strong SESSION_SECRET

# 3. Create local PostgreSQL database (if using local Postgres)
createdb reddex_pulse

# 4. Run database migrations
pnpm db:migrate

# 5. Bootstrap roles, categories, default trusted sources & optional initial admin
pnpm db:bootstrap

# 6. Start development server
pnpm dev
```

### Worker Commands (Separate Background Process)

```bash
# Fetch latest metadata from active cybersecurity RSS/advisory sources
pnpm worker:ingest

# Process NORMALIZED raw articles through Gemini AI (or extractive fallback)
pnpm worker:ai

# Sync official CISA KEV & NVD CVE intelligence
pnpm worker:intel

# Draft a Daily or Weekly briefing from PUBLISHED stories
pnpm worker:briefing daily
pnpm worker:briefing weekly
```

## 2. Environment Variables

See `.env.example` for the complete template:

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string (local Postgres or Supabase pooler/direct URL) |
| `SESSION_SECRET` | Yes | High-entropy random secret (≥32 chars) used for HMAC/MFA encryption |
| `NEXT_PUBLIC_SITE_URL` | Yes | Canonical public URL (e.g., `http://localhost:3000` or `https://pulse.reddex.io`) |
| `GEMINI_API_KEY` | Optional | Google Gemini API key (free tier supported). If omitted, AI service uses labeled extractive fallback. |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-3.5-flash-lite` |
| `NVD_API_KEY` | Optional | Free NIST NVD API key for higher CVE sync rate limits |
| `ADMIN_BOOTSTRAP_EMAIL` | Optional | Email for initial local admin creation during `pnpm db:bootstrap` |
| `ADMIN_BOOTSTRAP_PASSWORD` | Optional | Strong password (≥12 chars) for initial admin creation (never commit real secrets) |

## 3. Zero-Cost-First Production Deployment

### Frontend & APIs — Vercel
1. Connect the GitHub repository to Vercel.
2. Configure environment variables (`DATABASE_URL`, `SESSION_SECRET`, `NEXT_PUBLIC_SITE_URL`, optional `GEMINI_API_KEY`, `NVD_API_KEY`).
3. Build command: `pnpm build` (automatically verified by TypeScript strict checks).
4. Health check endpoint: `GET /api/health`.

### Database — Supabase (Managed PostgreSQL)
1. Create a free Supabase project.
2. Copy the PostgreSQL connection string into `DATABASE_URL` (use direct connection for `pnpm db:migrate` and transaction pooler with SSL for runtime).
3. Enable daily automated backups in Supabase Dashboard (or schedule `pg_dump` backups to encrypted object storage).

### Background Worker — GitHub Actions (Scheduled Serverless Execution)
Because free frontend tiers do not run persistent daemons, scheduled ingestion, AI processing, and threat intel sync run via `.github/workflows/worker-schedule.yml`:
- Every 30 minutes: `pnpm worker:ingest && pnpm worker:ai`
- Every 6 hours: `pnpm worker:intel`
- Daily at 06:00 UTC: `pnpm worker:briefing daily`
- Weekly on Monday 07:00 UTC: `pnpm worker:briefing weekly`

## 4. Monitoring, Logging & Backups
- Structured JSON logs emitted by ingestion, AI, intelligence, and API error handlers.
- `/api/health` checks live PostgreSQL readiness and returns latency + status.
- Recommended backup command for self-hosted Postgres:
  `pg_dump --format=custom --no-owner "$DATABASE_URL" > backup_$(date +%Y%m%d).dump`
