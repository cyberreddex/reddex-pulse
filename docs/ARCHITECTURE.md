# REDDEx Pulse — System Architecture

## 1. Zero-Cost-First Technology Stack

To keep infrastructure minimal, maintainable, and deployable at zero initial cost while maintaining clean service boundaries, REDDEx Pulse uses a **modular Next.js App Router + PostgreSQL + Standalone TypeScript Worker** architecture:

| Layer | Technology | Rationale |
|---|---|---|
| **Web & Admin App** | Next.js 15/16 (App Router), React 19, TypeScript (strict) | Server Components for SEO/performance, co-located typed API Route Handlers, zero-cost Vercel deployment. |
| **Styling & UI** | Tailwind CSS v4, custom cyber-editorial tokens, Radix primitives / accessible custom components, `lucide-react` | Full visual control without bloated generic UI kits; strict WCAG 2.2 accessibility. |
| **Motion** | Framer Motion (`motion/react` / `framer-motion`) | Purposeful editorial transitions with `useReducedMotion` support; avoids heavy 3D/GSAP overhead where unnecessary. |
| **Database & ORM** | PostgreSQL 14+ (local Postgres in dev, Supabase Postgres in prod) + Drizzle ORM + `pg` | Type-safe SQL, clean versioned migrations, zero vendor lock-in, full transaction & index support. |
| **Validation** | Zod | Single source of truth for API boundaries, environment validation, RSS parsing, and AI structured outputs. |
| **AI Layer** | Provider-independent interface (`AIProvider`) with **Google Gemini API** (`@google/genai` or REST) primary + explicit deterministic extractive fallback when unconfigured | Decouples domain logic from LLM vendor; enforces strict JSON schemas and anti-hallucination verification. |
| **Background Worker** | Standalone TypeScript CLI (`src/services/worker/cli.ts`) run via GitHub Actions cron / external scheduler / local CLI | Decoupled from serverless request timeouts; zero-cost scheduled execution via GitHub Actions or free cron workers. |
| **Testing** | Vitest (unit, integration, security) + Playwright (E2E & responsive verification) | Fast TypeScript-native test execution and real browser testing. |

## 2. Repository Structure

```text
/
├── docs/                          # Architecture, schema, API, security, deployment & context docs
├── drizzle/                       # Versioned SQL migrations generated/managed for PostgreSQL
├── public/                        # Static assets, icons, robots/manifest assets
├── src/
│   ├── app/
│   │   ├── (public)/              # Public editorial site (SSR/ISR, SEO metadata, clean layout)
│   │   ├── admin/                 # Protected editorial & intelligence admin console
│   │   ├── api/                   # Public, Reader, and Admin REST API route handlers
│   │   ├── sitemap.ts             # Dynamic XML sitemap (stories, categories, static pages)
│   │   ├── news-sitemap.xml/      # Google News eligible XML sitemap (last 48h published)
│   │   └── robots.ts              # Robots directives (blocks /admin & /api)
│   ├── components/
│   │   ├── ui/                    # Cyber-editorial design system primitives
│   │   ├── layout/                # Public navigation, footer, ticker, admin shell
│   │   ├── news/                  # Story cards, editorial grids, reading mode switcher, Ask AI
│   │   ├── intel/                 # Vulnerability radar, threat actor/malware/ATT&CK views
│   │   └── admin/                 # Review inbox, state actions, source manager, audit table
│   ├── lib/
│   │   ├── config/                # Validated env config & editorial constants
│   │   ├── db/                    # Drizzle client, full schema, transactions, seed bootstrap
│   │   ├── auth/                  # Password hashing (scrypt), sessions, RBAC, TOTP MFA
│   │   ├── security/              # SSRF URL validator, rate limiter, CSRF, HTML sanitizer, audit logger
│   │   ├── validation/            # Shared Zod schemas for APIs, ingestion, AI outputs
│   │   ├── workflow/              # Editorial state machine & strict transition rules
│   │   ├── ingestion/             # RSS/Atom/JSON advisory fetchers, normalization, source registry
│   │   ├── clustering/            # Canonical URL, headline normalization, Jaccard/trigram clustering
│   │   ├── ai/                    # Provider-agnostic AI service, Gemini adapter, prompt-injection guard
│   │   ├── intelligence/          # CISA KEV, NVD CVE 2.0, MITRE ATT&CK sync & normalization
│   │   └── briefings/             # Daily & Weekly briefing draft generator (approved stories only)
│   └── services/
│       └── worker/                # Standalone worker entrypoints (ingest, process-ai, sync-intel, briefings)
└── tests/
    ├── unit/                      # State machine, clustering, AI parser, validation, SSRF, TOTP
    ├── integration/               # DB migrations, API endpoints, auth/RBAC, ingestion idempotency
    ├── security/                  # Auth boundaries, SSRF blocking, prompt injection, rate limits
    └── e2e/                       # Playwright desktop & mobile user/admin journeys
```

## 3. Data & Editorial Pipeline

```text
[Trusted Feeds / Advisories]
   │  (SSRF-checked HTTPS fetch, timeouts, size caps)
   ▼
[raw_articles]  ──(idempotent dedupe by canonical_url / external_id)──► [source_fetch_logs]
   │
   ▼  (State: DISCOVERED → FETCHED → NORMALIZED)
[Clustering Engine]  ──► Finds duplicate candidates (URL, title similarity, CVE overlap guard)
   │
   ▼  (State: PROCESSING → AI_READY)
[AI Processing Service]  (Delimited untrusted input + Gemini JSON schema + CVE evidence verifier)
   │
   ▼  (State: PENDING_REVIEW)
[Admin Review Inbox]  ◄── ONLY authorized EDITOR / ADMIN / SUPER_ADMIN
   │  (Approve / Edit / Reject / Merge / Separate / Schedule / Publish)
   │  (Every action recorded in audit_logs)
   ▼  (State: APPROVED → SCHEDULED → PUBLISHED)
[Public Website & Public APIs]  (Strictly filtered to status = 'PUBLISHED')
```

## 4. External Service Dependencies

| Service | Tier | Required? | Behavior When Unconfigured |
|---|---|---|---|
| **PostgreSQL** (Local / Supabase) | Free | Required | Local PostgreSQL used in dev; Supabase free tier in production. |
| **Google Gemini API** (`GEMINI_API_KEY`) | Free tier | Optional in dev | Uses explicit deterministic extractive fallback (`provider: "extractive-fallback"`) with warnings; never fabricates facts. |
| **NVD CVE 2.0 API** (`NVD_API_KEY`) | Free | Optional key | Works unauthenticated at lower public rate limits; optional free API key raises quota. |
| **CISA KEV Catalog** | Free / Public | No key needed | Official CISA JSON feed (`known_exploited_vulnerabilities.json`). |
| **Public Security RSS Feeds** | Free / Public | No key needed | BleepingComputer, The Hacker News, SecurityWeek, Dark Reading, CISA Advisories, Microsoft Security Blog, Unit 42, Google Threat Intelligence (metadata & links only). |
| **Vercel** | Free (Hobby) | Deployment | Hosts Next.js public & admin app. |
| **GitHub Actions** | Free tier | Deployment | Runs scheduled worker jobs (ingestion, intel sync, briefing drafts) outside Vercel serverless limits. |
