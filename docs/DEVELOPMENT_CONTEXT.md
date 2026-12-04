# REDDEx Pulse — Development Context

> Concise living engineering log.

## Current Status
- **Current Phase:** Phases 0–17 Complete & Verified
- **Last Updated:** 2026-12-04

## Skills Inspected (On-Demand Tracker)
- `nextjs-app-router-patterns` (Phase 0 — App Router rendering, layouts, streaming, boundaries)
- `api-and-interface-design` (Phase 0 — Contract-first APIs, consistent error schema, pagination)
- `tailwind-4-docs` (Phase 1–2 — Tailwind CSS v4 setup)
- `security-and-hardening` (Phase 1 & 13 — Threat modeling, SSRF, auth/sessions, LLM output handling, dependency audit)
- `frontend-design` (Phase 2 — Cyber-editorial hierarchy, typography, restrained motion)
- `verification-before-completion` (Phase 16–17 — Evidence-backed verification gates)

## Completed Milestones
- [x] **Phase 0:** Environment inspection, architecture, schema, API, security & deployment docs created in `docs/`.
- [x] **Phase 1:** Next.js App Router + React 19 + TypeScript strict + Tailwind v4 + Drizzle ORM + PostgreSQL (`reddex_pulse`) + Vitest foundation verified.
- [x] **Phase 2:** Cyber-editorial dark design system (`#080B0D`–`#17212A`, `#B6FF56`, `#36D9E8`, `#FF555D`, Space Grotesk / Inter / JetBrains Mono) and reusable accessible UI component library (`src/components/ui/*`).
- [x] **Phases 3–4:** All 15 public pages (`/`, `/news`, `/breaking`, `/category/[slug]`, `/news/[slug]`, `/intelligence`, `/vulnerabilities`, `/briefings/daily`, `/briefings/weekly`, `/research`, `/search`, `/about`, `/editorial-policy`, `/privacy`, `/terms`) + optional Reader `/account`, dual reading modes (Simple vs Technical), Bookmark, Share, Copy Link, Ask AI, and Report Correction.
- [x] **Phase 5:** Full 26-table PostgreSQL schema with versioned Drizzle SQL migration (`drizzle/0000_pink_nuke.sql`), idempotent bootstrap, scrypt auth, DB sessions, RBAC, and RFC 6238 TOTP MFA.
- [x] **Phases 6–8:** SSRF-hardened RSS/Atom ingestion engine (verified 8/8 real sources), Gemini AI provider + labeled extractive fallback with nonce prompt-injection isolation and CVE anti-hallucination guard, canonical URL + headline similarity deduplication & clustering.
- [x] **Phase 9:** Protected `/admin` Editorial Console enforcing 12-state publishing state machine, edit/approve/publish/schedule/reject/reprocess/merge/separate controls, source manager, briefing/correction review, TOTP MFA enrollment, and immutable audit logs.
- [x] **Phases 10–12:** Live CISA KEV + NIST NVD CVE 2.0 sync (verified 35 KEV + 20 NVD records), official MITRE ATT&CK references, unified search, and Daily/Weekly briefing draft generator.
- [x] **Phases 13–15:** CSP & security headers, CSRF origin check, sliding-window rate limits, accessibility landmarks/focus/reduced-motion, dynamic SEO metadata, canonical URLs, JSON-LD `NewsArticle`, `robots.txt`, `sitemap.xml`, and `news-sitemap.xml`.
- [x] **Autonomous Publishing Engine (User-Requested Update):** Implemented deterministic `evaluateAutoPublishGate()` (`src/lib/workflow/auto-publish.ts`) + `runFullAutonomousCycle()` (`src/lib/workflow/autonomous-runner.ts`). Validates trusted `OFFICIAL`/`HIGH` active source, HTTPS canonical URL, live Gemini provider (`gemini-3.5-flash-lite`), confidence ≥ 70%, completeness, zero anti-hallucination warnings, and zero strong duplicate overlap before autonomously publishing stories & daily/weekly briefings (with full `audit_logs` trail). Low-confidence, fallback, or flagged items are safely held in `PENDING_REVIEW`.
- [x] **Phases 16–17:** Automated unit/security/integration test suite (`pnpm test`), live production HTTP verification across all routes & auth boundaries, GitHub Actions scheduled worker workflow (`.github/workflows/worker-schedule.yml`), and deployment guide.

## Known Limitations & Future Roadmap
1. **GEMINI_API_KEY Unconfigured Locally:** When `GEMINI_API_KEY` is blank, AI processing and Ask AI run in explicit, labeled `extractive-fallback` mode and attach a warning for editors. Add a free-tier Gemini key to `.env.local` to enable live LLM summarization and Q&A.
2. **In-Memory Rate Limiter:** Suitable for single-instance deployment; swap `src/lib/security/rate-limit.ts` to Upstash Redis or PostgreSQL table when scaling horizontally across multiple serverless instances.
3. **Semantic Vector Search (`pgvector`):** Planned V2 enhancement once `pgvector` embeddings are enabled for cross-story semantic clustering and similarity search.
4. **Threat Actor / Malware / IOC Feeds:** Schema and public hub are fully implemented; automated STIX/TAXII & MISP feed connectors are planned for V2 alongside analyst-curated dossiers.
5. **Email Delivery for Newsletter:** Subscriptions and cadences are persisted in PostgreSQL (`newsletter_subscriptions`); connect Resend or Postmark when ready to dispatch live outbound emails.
