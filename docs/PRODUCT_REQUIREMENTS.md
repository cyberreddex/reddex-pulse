# REDDEx Pulse — Product Requirements Document

**Product Name:** REDDEx Pulse  
**Tagline:** *The Pulse of the Cyber World.*  
**Category:** Cybersecurity News, Threat Intelligence, and AI-Powered Information Platform  

---

## 1. Vision & Core Principle

REDDEx Pulse centralizes cybersecurity developments from verifiable, high-reliability sources, processes and structures them through a guarded AI pipeline, and presents them in a cyber-editorial web experience approachable for beginners while technically deep for practitioners.

Every published story must answer:
1. **What happened?** (Concise summary)
2. **Why does it matter?** (Impact & editorial context)
3. **Who or what is affected?** (Vendors, products, CVEs, sectors)
4. **What is the technical context?** (Dual-mode: Simple Explanation & Technical Breakdown)
5. **What should security professionals know?** (Defensive recommendations backed by source evidence)
6. **Where can it be verified?** (Canonical source references & timestamps)

## 2. Target Audience

- **Beginners & Students:** Use Simple Explanation mode, Research & Learning hub, Daily/Weekly Briefings.
- **SOC Analysts, Incident Responders & Security Researchers:** Use Technical Breakdown mode, Vulnerability Radar (NVD + CISA KEV), Threat Intelligence hub (actors, malware, campaigns, MITRE ATT&CK techniques), Ask AI contextual assistant.
- **IT & Security Decision-Makers:** Use Daily/Weekly Briefings, Importance-ranked feeds, and verified executive summaries.

## 3. Non-Negotiable Product Invariants

1. **Zero fabricated data:** No fake news articles, invented CVEs, fake live counters, or synthetic threat intelligence in production. Empty states are shown cleanly when no verified records exist.
2. **Human-in-the-loop publishing:** No unapproved AI output may be published automatically. Every story traverses the controlled editorial state machine and requires explicit authorized editor/admin approval.
3. **Verifiable attribution:** Every published story links to one or more original source URLs and preserves publisher metadata. Only legally permitted feed metadata/excerpts are stored.
4. **Untrusted external inputs:** All RSS feeds, API responses, and user inputs are validated, sanitized, and isolated against SSRF, XSS, and prompt injection.
5. **Working controls:** Every interactive button, bookmark, share, copy link, reading mode toggle, Ask AI query, correction report, search filter, and admin workflow performs its advertised action against real persistence.

## 4. Functional Scope

### 4.1 Public Platform (Unauthenticated Read Access + Optional Reader Accounts)
- **Homepage (`/`):** Hero (*"THE CYBER WORLD NEVER SLEEPS."*), Breaking News Ticker, Featured Editorial Grid, Latest Cyber News, Category Navigation, Trending Topics, Threat Intelligence Snapshot, Vulnerability Highlights, Daily Cyber Briefing preview, Newsletter subscription, Footer.
- **News Surfaces:** All News (`/news`), Breaking News (`/breaking`), Category views (`/category/[slug]`), Article Detail (`/news/[slug]`) with Simple vs. Technical mode toggle, source attribution, related stories, bookmarking, sharing, copy link, Ask AI contextual panel, and Report a Correction form.
- **Intelligence Surfaces:** Threat Intelligence Hub (`/intelligence` — actors, malware, campaigns, MITRE ATT&CK techniques, verified IOCs with freshness & confidence), Vulnerability Radar (`/vulnerabilities` — CISA KEV & NVD CVE records with CVSS & KEV badges).
- **Briefings & Learning:** Daily Briefing (`/briefings/daily`), Weekly Briefing (`/briefings/weekly`), Research & Learning (`/research`).
- **Discovery & Personalization:** Unified Search (`/search`) across headlines, summaries, categories, tags, CVEs, actors, malware, techniques; optional Reader account (`/account`, `/auth/login`, `/auth/register`) for synced bookmarks, reading history, and newsletter preferences.
- **Trust & Legal:** About (`/about`), Editorial Policy (`/editorial-policy`), Privacy Policy (`/privacy`), Terms of Service (`/terms`).

### 4.2 Protected Admin & Editorial Console (`/admin`)
- **Authentication & RBAC:** Session-based auth with scrypt password hashing, TOTP MFA enrollment/verification for admins, role enforcement (`SUPER_ADMIN`, `ADMIN`, `EDITOR`, `ANALYST`).
- **Dashboard:** Real database metrics (discovered, awaiting review, published, rejected, processing failures, active sources, recent ingestion runs).
- **Review Inbox:** Side-by-side inspection of original source metadata vs. AI-generated headline, simple/technical summaries, extracted entities, duplicate candidates, validation warnings, and AI confidence.
- **Editorial Actions:** Approve, Edit & Approve, Reject, Request Reprocessing, Merge Stories, Separate Stories, Schedule Publication, Publish Immediately, Unpublish/Archive.
- **Sources & Pipelines:** Manage RSS/API sources, trigger idempotent ingestion/intel sync/AI processing/briefing drafts, view fetch logs.
- **Audit Log:** Immutable log of all administrative actions.

## 5. Implementation Milestones

| Milestone | Scope | Gate |
|---|---|---|
| Phase 0 | Environment inspection, architecture & core docs | Docs complete |
| Phase 1 | Next.js App Router + TypeScript strict + Drizzle + PostgreSQL + Vitest | Foundation Gate |
| Phase 2 | Cyber-editorial design tokens, typography, core UI component library | Design Gate |
| Phase 3–4 | Public pages, editorial layouts, dual reading modes, article interactions | Frontend Gate |
| Phase 5 | Full PostgreSQL schema, migrations, RBAC auth, MFA, core REST APIs | Backend Gate |
| Phase 6–8 | SSRF-hardened ingestion engine, Gemini AI pipeline, deduplication & clustering | Automation Gate |
| Phase 9 | Protected Admin Console, editorial review state machine, audit trails | Security & Workflow Gate |
| Phase 10–12 | Threat intel (CISA KEV, NVD, MITRE ATT&CK), unified search, briefings | Intelligence Gate |
| Phase 13–15 | Security hardening, CSP/headers, rate limiting, a11y, SEO, sitemaps, JSON-LD | Production Hardening |
| Phase 16–17 | Unit/integration/security/E2E verification, production build, deployment guide | Production Readiness Gate |
