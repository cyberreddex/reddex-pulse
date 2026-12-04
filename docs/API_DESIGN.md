# REDDEx Pulse — API Design

## 1. Conventions & Error Contract

- All responses return JSON with `camelCase` keys and standard HTTP status codes.
- Every error follows one consistent shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable message",
    "details": {}
  }
}
```

- Pagination contract for all list endpoints:

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "totalItems": 0,
    "totalPages": 0
  }
}
```

- **Public Isolation Rule:** Public endpoints strictly filter `editorial_status = 'PUBLISHED'`. Unpublished, rejected, pending, or raw records are never exposed outside authenticated admin routes.

## 2. Public API Endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Service & DB connectivity health check |
| `GET` | `/api/stories` | List published stories (`page`, `pageSize`, `category`, `tag`, `breaking`, `featured`, `minImportance`, `source`, `fromDate`, `toDate`, `sort`) |
| `GET` | `/api/stories/[slug]` | Single published story with source references, entities, tags, related stories |
| `POST` | `/api/stories/[slug]/ask` | Ask AI about a specific published story (grounded strictly in story + source facts, rate-limited) |
| `POST` | `/api/stories/[slug]/corrections` | Submit a correction report for a published story |
| `GET` | `/api/categories` | List categories with published story counts |
| `GET` | `/api/search` | Unified search across stories, CVEs, threat actors, malware, techniques (`q`, `category`, `source`, `minImportance`, `fromDate`, `toDate`, `page`) |
| `GET` | `/api/vulnerabilities` | List NVD/CISA KEV vulnerabilities (`kevOnly`, `severity`, `q`, `page`, `pageSize`) |
| `GET` | `/api/intelligence` | List threat actors, malware families, campaigns, MITRE ATT&CK techniques, verified IOCs (`type`, `q`) |
| `GET` | `/api/briefings` | List published daily/weekly briefings (`type=DAILY|WEEKLY`) |
| `POST` | `/api/newsletter` | Subscribe to daily/weekly cybersecurity briefings (idempotent by email, rate-limited) |

## 3. Authentication & Reader Endpoints

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/auth/register` | Create optional reader account (`READER` role only) |
| `POST` | `/api/auth/login` | Authenticate user (returns `mfaRequired: true` if admin MFA is active) |
| `POST` | `/api/auth/mfa/verify` | Verify TOTP 6-digit code to elevate session (`mfa_verified = true`) |
| `POST` | `/api/auth/mfa/setup` | Generate TOTP secret & `otpauth://` URI for authenticated admin |
| `POST` | `/api/auth/mfa/confirm` | Confirm TOTP enrollment with valid code |
| `POST` | `/api/auth/logout` | Invalidate current session & clear cookie |
| `GET` | `/api/auth/me` | Return current authenticated user profile & role |
| `GET` / `POST` / `DELETE` | `/api/bookmarks` | List, add, or remove reader bookmarks |
| `GET` / `POST` | `/api/reading-history` | Record & retrieve reader history |

## 4. Protected Admin API Endpoints (`/api/admin/*`)

Every route enforces: valid session + active account + authorized role (`SUPER_ADMIN`, `ADMIN`, `EDITOR`, or `ANALYST` for read-only views) + MFA verification when `mfa_enabled` is true + CSRF origin check + audit log write on mutations.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/admin/dashboard` | Real DB counts (discovered, pending, published, rejected, failed, active sources, recent fetch logs) |
| `GET` | `/api/admin/stories` | List stories in any editorial status with source refs, warnings, duplicate candidates |
| `GET` | `/api/admin/stories/[id]` | Full editorial inspection payload + review history |
| `PATCH` | `/api/admin/stories/[id]` | Edit headline, summaries, simple/technical breakdowns, category, importance, breaking/featured flags |
| `POST` | `/api/admin/stories/[id]/transition` | Execute validated state transition (`APPROVE`, `EDIT_APPROVE`, `REJECT`, `REPROCESS`, `SCHEDULE`, `PUBLISH`, `UNPUBLISH`, `ARCHIVE`) |
| `POST` | `/api/admin/stories/merge` | Merge duplicate story into primary story while preserving all `story_sources` |
| `POST` | `/api/admin/stories/[id]/separate` | Split a `story_source` back out into a separate `PENDING_REVIEW` story |
| `GET` / `POST` / `PATCH` | `/api/admin/sources` | View, register, toggle active status, or edit ingestion sources |
| `POST` | `/api/admin/jobs/ingest` | Trigger idempotent RSS/advisory ingestion run |
| `POST` | `/api/admin/jobs/process-ai` | Trigger AI processing for `NORMALIZED` raw articles |
| `POST` | `/api/admin/jobs/sync-intel` | Trigger CISA KEV + NVD vulnerability sync |
| `POST` | `/api/admin/jobs/generate-briefing` | Draft a Daily or Weekly briefing from approved/published stories only |
| `GET` / `PATCH` | `/api/admin/briefings` | Review, approve, and publish briefing drafts |
| `GET` | `/api/admin/audit-logs` | Paginated immutable audit log viewer |
| `GET` / `PATCH` | `/api/admin/corrections` | Review and resolve reader-submitted correction reports |
