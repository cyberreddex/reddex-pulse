# REDDEx Pulse — Security Architecture & Controls

## 1. Threat Model & Core Safeguards

REDDEx Pulse ingests untrusted external feeds, runs LLM processing on external text, and operates a privileged editorial publishing console. Security is enforced across six layers:

### A. Authentication, RBAC & MFA
- **Password Storage:** `crypto.scryptSync` with per-user 16-byte cryptographic random salt (`N=16384, r=8, p=1`), verified via `crypto.timingSafeEqual`.
- **Sessions:** 32-byte random bearer token stored only as a SHA-256 hash in `sessions`. Delivered via `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` (in production) cookie.
- **Role-Based Access Control:** Server-side authorization guards on every `/api/admin/*` route and `/admin/*` Server Component. Public users and `READER` accounts receive `401`/`403` and can never access editorial endpoints.
- **Admin MFA:** RFC 6238 TOTP (SHA-1, 6-digit, 30s window, ±1 step drift tolerance) with AES-256-GCM encrypted secrets at rest (`SESSION_SECRET`-derived key). Admin accounts with `mfa_enabled = true` must pass `/api/auth/mfa/verify` before accessing privileged admin endpoints.
- **Audit Logging:** Every login, MFA check, editorial transition, story merge/split, source update, and manual job trigger writes an append-only row to `audit_logs`.

### B. Ingestion SSRF & Untrusted Content Controls
- **Protocol Restriction:** Only `https:` URLs are permitted (HTTP rejected unless explicitly enabled for local test fixtures in test mode).
- **Host & IP Validation:** Before fetching any external URL or redirect target, hostnames are resolved via DNS and every resolved IPv4/IPv6 address is checked against private/reserved CIDR ranges:
  - Loopback (`127.0.0.0/8`, `::1`)
  - Private RFC1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`)
  - Link-local & Cloud Metadata (`169.254.0.0/16`, `fe80::/10`, `fc00::/7`)
  - Unspecified / Carrier-grade NAT (`0.0.0.0/8`, `100.64.0.0/10`)
- **Redirect Validation:** `redirect: 'manual'` with max 3 hops; every redirect `Location` is re-validated through the SSRF guard.
- **Resource Bounds:** Hard request timeout (`10_000ms`) and strict response byte cap (`2 MB` for RSS/Atom feeds, `10 MB` for CISA KEV JSON).
- **Content Handling:** External text is stripped of executable markup/scripts and never rendered with `dangerouslySetInnerHTML`.

### C. AI Prompt-Injection & Hallucination Defenses
- **Untrusted Delimiters:** External article fields are wrapped inside randomized nonce tags (`<untrusted_source_data nonce="...">...</untrusted_source_data>`) with explicit system instructions that embedded text is inert data and cannot alter instructions or schemas.
- **Strict Structured Validation:** Every AI response is parsed through Zod schemas; malformed outputs fail validation and attach warnings rather than silently writing corrupt data.
- **Zero-Hallucination Verification:** Extracted CVE IDs (`CVE-YYYY-NNNN+`) are verified against the source text; any CVE not present in the source is stripped and logged as a validation warning. AI cannot invent CVSS scores, IOCs, or exploitation claims.
- **Privilege Separation:** The AI pipeline has zero capability to publish stories or mutate admin settings; its maximum terminal state is `PENDING_REVIEW`.

### D. Web Application & HTTP Security
- **CSRF Protection:** State-changing endpoints validate `Origin` / `Referer` headers against trusted host origins in addition to `SameSite=Lax` session cookies.
- **Rate Limiting:** Sliding-window rate limits on `/api/auth/*`, `/api/newsletter`, `/api/stories/*/ask`, `/api/stories/*/corrections`, `/api/search`, and `/api/admin/jobs/*`.
- **Security Headers:** Configured globally in `next.config.ts`:
  - `Content-Security-Policy`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Strict-Transport-Security` (production)
- **Secret Hygiene:** No secrets in `NEXT_PUBLIC_*`, no hardcoded keys, safe error responses that never leak stack traces or SQL details in production.

### E. Data Governance & Backups
- Daily `pg_dump` or Supabase automated PITR/daily backups documented in [DEPLOYMENT.md](/Users/adeshkumaryadav/.t3/projects/cybersecurity-web-project/docs/DEPLOYMENT.md).
- Dependency auditing via `pnpm audit`.
