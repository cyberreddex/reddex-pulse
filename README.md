# REDDEx Pulse

**The Pulse of the Cyber World.**

REDDEx Pulse is a production-ready cybersecurity news, threat intelligence, and AI-assisted editorial platform engineered with Next.js App Router, TypeScript (strict), Tailwind CSS v4, Drizzle ORM, and PostgreSQL.

## Core Principles

- **Zero fabricated content:** No synthetic news, invented CVEs, fake statistics, or fabricated threat intelligence.
- **100% Autonomous Source-Validated Publishing:** Zero admin panel and zero manual intervention required. The built-in Next.js scheduler (`src/instrumentation.ts`), background stale-refresh, Vercel Cron (`/api/cron/sync`), and GitHub Actions (`pnpm worker:auto`) continuously fetch trusted feeds, run Gemini 3.5 Flash Lite structured analysis, enforce anti-hallucination & source-reliability gates, sync CISA KEV + NIST NVD, and auto-publish stories & daily/weekly briefings.
- **Verifiable primary attribution:** Every story preserves outbound source references and separates confirmed facts, reported claims, and analytical context.
- **Dual reading modes + Rapid Pulse Deck:** Switch seamlessly between **Simple Explanation** and **Technical Breakdown**, or scan stories at high velocity in `/pulse`.
- **Security-first engineering:** SSRF-hardened feed fetching, prompt-injection nonce delimiters, CVE anti-hallucination verification, rate limiting, CSRF origin verification, CSP headers, and immutable audit logs.

## Documentation

- [Product Requirements](docs/PRODUCT_REQUIREMENTS.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [API Design](docs/API_DESIGN.md)
- [Security Controls](docs/SECURITY.md)
- [Setup & Deployment Guide](docs/DEPLOYMENT.md)
- [Development Context](docs/DEVELOPMENT_CONTEXT.md)

## Quick Start (Local Development)

```bash
# 1. Install dependencies
pnpm install

# 2. Configure local environment
cp .env.example .env.local
# Update DATABASE_URL, SESSION_SECRET, and optional GEMINI_API_KEY / ADMIN_BOOTSTRAP_*

# 3. Create PostgreSQL database, apply migrations & bootstrap roles/categories/sources
createdb reddex_pulse
pnpm db:migrate
pnpm db:bootstrap

# 4. Run real ingestion, AI processing & official CISA KEV / NVD CVE sync
pnpm worker:intel
pnpm worker:ingest
pnpm worker:ai

# 5. Start the web & editorial console server
pnpm dev
```

Visit `http://localhost:3000` for the public cyber-editorial site and `http://localhost:3000/admin` for the protected Editorial Desk.

## Testing & Verification

```bash
pnpm typecheck
pnpm test
pnpm build
```
