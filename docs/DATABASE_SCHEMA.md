# REDDEx Pulse — Database Schema

PostgreSQL 14+ managed via Drizzle ORM (`src/lib/db/schema.ts`) and versioned SQL migrations (`drizzle/`).

## Design Principles

1. **Strict Separation of Raw vs. Editorial Data:** External fetched items live in `raw_articles`; curated, publishable editorial records live in `stories` and `article_summaries`. Public queries read ONLY `stories` with `editorial_status = 'PUBLISHED'`.
2. **Referential Integrity & Indexes:** UUID primary keys (`gen_random_uuid()`), explicit foreign keys with intentional `ON DELETE` rules, composite & GIN/trigram/BTREE indexes for search and feed pagination.
3. **Auditability:** All editorial reviews (`editorial_reviews`) and admin operations (`audit_logs`) are append-only with actor ID, timestamp, IP/user-agent metadata, and structured diff/context.

## Core Tables

### Identity, Auth & Authorization
- `roles` — `id`, `name` (`SUPER_ADMIN`, `ADMIN`, `EDITOR`, `ANALYST`, `READER`), `description`, `permissions` (jsonb), `created_at`
- `users` — `id`, `email` (unique), `password_hash`, `display_name`, `role_id` (FK → `roles`), `is_active`, `mfa_enabled`, `mfa_secret_encrypted`, `preferences` (jsonb), `last_login_at`, `created_at`, `updated_at`
- `sessions` — `id`, `user_id` (FK → `users`), `token_hash` (unique), `mfa_verified`, `ip_address`, `user_agent`, `expires_at`, `created_at`

### Source Ingestion & Raw Content
- `sources` — `id`, `name`, `slug` (unique), `website_url`, `feed_url`, `source_type` (`RSS`, `ATOM`, `API`, `ADVISORY`, `VENDOR_BLOG`), `category_hint`, `reliability_tier` (`OFFICIAL`, `HIGH`, `STANDARD`, `COMMUNITY`), `is_active`, `fetch_interval_minutes`, `last_fetched_at`, `last_success_at`, `last_error`, `created_at`, `updated_at`
- `source_fetch_logs` — `id`, `source_id` (FK → `sources`), `status` (`SUCCESS`, `PARTIAL`, `FAILED`), `items_discovered`, `items_inserted`, `items_deduplicated`, `http_status`, `duration_ms`, `error_message`, `started_at`, `completed_at`
- `raw_articles` — `id`, `source_id` (FK → `sources`), `external_id`, `canonical_url` (unique), `original_headline`, `raw_excerpt`, `author_name`, `published_at`, `fetched_at`, `content_hash`, `normalized_headline`, `processing_status` (editorial state enum), `processing_error`, `retry_count`, `raw_metadata` (jsonb), `created_at`

### Editorial Stories & Summaries
- `categories` — `id`, `name`, `slug` (unique), `description`, `accent_color`, `display_order`, `created_at`
- `tags` — `id`, `name`, `slug` (unique), `created_at`
- `stories` — `id`, `slug` (unique), `editorial_headline`, `original_headline`, `short_summary`, `full_explanation`, `simple_explanation`, `technical_breakdown`, `defensive_recommendations` (jsonb), `why_it_matters`, `who_is_affected`, `category_id` (FK → `categories`), `importance_score` (0–100), `is_breaking`, `is_featured`, `editorial_status` (12-state workflow enum), `ai_confidence` (0–100), `ai_provider`, `ai_model`, `validation_warnings` (jsonb), `fact_classification` (jsonb — confirmed facts vs. reported claims vs. AI analysis), `author_attribution`, `canonical_source_url`, `published_at`, `scheduled_for`, `approved_by` (FK → `users`), `approved_at`, `created_at`, `updated_at`
- `story_sources` — `id`, `story_id` (FK → `stories`), `raw_article_id` (FK → `raw_articles`), `source_id` (FK → `sources`), `source_url`, `source_title`, `source_published_at`, `is_primary`, `created_at` (unique `(story_id, raw_article_id)`)
- `article_summaries` — `id`, `story_id` (FK → `stories`), `mode` (`SIMPLE`, `TECHNICAL`, `EXECUTIVE`), `content`, `provider`, `model`, `prompt_version`, `confidence`, `created_at`
- `story_tags` — `story_id` (FK → `stories`), `tag_id` (FK → `tags`), composite PK
- `story_entities` — `id`, `story_id` (FK → `stories`), `entity_type` (`CVE`, `THREAT_ACTOR`, `MALWARE`, `VENDOR`, `PRODUCT`, `SECTOR`, `TECHNIQUE`, `CAMPAIGN`), `entity_value`, `normalized_value`, `verified_in_source` (boolean), `confidence`, `created_at`
- `editorial_reviews` — `id`, `story_id` (FK → `stories`), `reviewer_id` (FK → `users`), `from_status`, `to_status`, `action` (`APPROVE`, `EDIT_APPROVE`, `REJECT`, `REPROCESS`, `MERGE`, `SEPARATE`, `SCHEDULE`, `PUBLISH`, `UNPUBLISH`, `ARCHIVE`), `notes`, `diff_snapshot` (jsonb), `created_at`

### Threat Intelligence & Vulnerabilities
- `vulnerabilities` — `id`, `cve_id` (unique), `title`, `description`, `cvss_v3_score`, `cvss_v3_vector`, `severity` (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`, `UNKNOWN`), `is_kev` (boolean), `kev_date_added`, `kev_due_date`, `kev_ransomware_use`, `affected_vendors` (jsonb), `affected_products` (jsonb), `cwe_ids` (jsonb), `references` (jsonb), `source_name`, `source_url`, `published_at`, `last_modified_at`, `synced_at`
- `threat_actors` — `id`, `slug` (unique), `name`, `aliases` (jsonb), `origin_region`, `motivation`, `target_sectors` (jsonb), `description`, `attribution_confidence` (`HIGH`, `MEDIUM`, `LOW`, `UNVERIFIED`), `evidence_summary`, `source_references` (jsonb), `first_seen`, `last_seen`, `updated_at`
- `malware_families` — `id`, `slug` (unique), `name`, `aliases` (jsonb), `malware_type`, `platforms` (jsonb), `description`, `capabilities` (jsonb), `confidence`, `source_references` (jsonb), `first_seen`, `last_seen`, `updated_at`
- `campaigns` — `id`, `slug` (unique), `name`, `description`, `threat_actor_id` (FK → `threat_actors`), `status` (`ACTIVE`, `HISTORICAL`, `MONITORING`), `target_sectors` (jsonb), `confidence`, `evidence_summary`, `source_references` (jsonb), `first_observed_at`, `last_observed_at`, `updated_at`
- `techniques` — `id`, `mitre_id` (unique, e.g. `T1566`), `name`, `tactic`, `description`, `platforms` (jsonb), `detection_guidance`, `mitre_url`, `updated_at`
- `indicators` — `id`, `ioc_type` (`IP`, `DOMAIN`, `URL`, `SHA256`, `MD5`, `EMAIL`, `CVE`), `value`, `threat_actor_id` (FK → `threat_actors`), `malware_family_id` (FK → `malware_families`), `campaign_id` (FK → `campaigns`), `validation_status` (`VERIFIED`, `REPORTED`, `EXPIRED`, `REVOKED`), `confidence`, `source_name`, `source_url`, `first_observed_at`, `last_observed_at`, `expires_at`, `created_at`

### Briefings, Engagement & Governance
- `briefings` — `id`, `slug` (unique), `briefing_type` (`DAILY`, `WEEKLY`), `title`, `period_start`, `period_end`, `executive_summary`, `sections` (jsonb), `story_ids` (jsonb), `status` (`DRAFT`, `PENDING_REVIEW`, `APPROVED`, `PUBLISHED`, `ARCHIVED`), `approved_by` (FK → `users`), `published_at`, `created_at`, `updated_at`
- `bookmarks` — `id`, `user_id` (FK → `users`), `story_id` (FK → `stories`), `created_at`, unique `(user_id, story_id)`
- `reading_history` — `id`, `user_id` (FK → `users`), `story_id` (FK → `stories`), `read_mode`, `last_read_at`, unique `(user_id, story_id)`
- `correction_reports` — `id`, `story_id` (FK → `stories`), `reporter_email`, `issue_type`, `description`, `status` (`OPEN`, `REVIEWED`, `RESOLVED`, `DISMISSED`), `created_at`
- `newsletter_subscriptions` — `id`, `email` (unique), `cadence` (`DAILY`, `WEEKLY`, `BOTH`), `status` (`ACTIVE`, `UNSUBSCRIBED`), `unsubscribe_token` (unique), `created_at`, `updated_at`
- `audit_logs` — `id`, `actor_id` (FK → `users`), `actor_email`, `action`, `resource_type`, `resource_id`, `ip_address`, `user_agent`, `metadata` (jsonb), `created_at`
