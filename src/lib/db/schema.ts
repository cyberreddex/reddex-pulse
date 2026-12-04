import {
  pgTable,
  pgEnum,
  uuid,
  text,
  varchar,
  integer,
  boolean,
  timestamp,
  real,
  jsonb,
  uniqueIndex,
  index,
  primaryKey,
} from "drizzle-orm/pg-core";

// ============================================================
// ENUMS
// ============================================================

export const roleNameEnum = pgEnum("role_name", [
  "SUPER_ADMIN",
  "ADMIN",
  "EDITOR",
  "ANALYST",
  "READER",
]);

export const editorialStatusEnum = pgEnum("editorial_status", [
  "DISCOVERED",
  "FETCHED",
  "NORMALIZED",
  "PROCESSING",
  "AI_READY",
  "PENDING_REVIEW",
  "NEEDS_REVISION",
  "APPROVED",
  "SCHEDULED",
  "PUBLISHED",
  "ARCHIVED",
  "REJECTED",
]);

export const sourceTypeEnum = pgEnum("source_type", [
  "RSS",
  "ATOM",
  "API",
  "ADVISORY",
  "VENDOR_BLOG",
]);

export const reliabilityTierEnum = pgEnum("reliability_tier", [
  "OFFICIAL",
  "HIGH",
  "STANDARD",
  "COMMUNITY",
]);

export const fetchStatusEnum = pgEnum("fetch_status", [
  "SUCCESS",
  "PARTIAL",
  "FAILED",
]);

export const summaryModeEnum = pgEnum("summary_mode", [
  "SIMPLE",
  "TECHNICAL",
  "EXECUTIVE",
]);

export const entityTypeEnum = pgEnum("entity_type", [
  "CVE",
  "THREAT_ACTOR",
  "MALWARE",
  "VENDOR",
  "PRODUCT",
  "SECTOR",
  "TECHNIQUE",
  "CAMPAIGN",
]);

export const severityEnum = pgEnum("severity_level", [
  "CRITICAL",
  "HIGH",
  "MEDIUM",
  "LOW",
  "UNKNOWN",
]);

export const confidenceLevelEnum = pgEnum("confidence_level", [
  "HIGH",
  "MEDIUM",
  "LOW",
  "UNVERIFIED",
]);

export const iocTypeEnum = pgEnum("ioc_type", [
  "IP",
  "DOMAIN",
  "URL",
  "SHA256",
  "MD5",
  "EMAIL",
  "CVE",
]);

export const iocValidationStatusEnum = pgEnum("ioc_validation_status", [
  "VERIFIED",
  "REPORTED",
  "EXPIRED",
  "REVOKED",
]);

export const briefingTypeEnum = pgEnum("briefing_type", ["DAILY", "WEEKLY"]);

export const newsletterCadenceEnum = pgEnum("newsletter_cadence", [
  "DAILY",
  "WEEKLY",
  "BOTH",
]);

export const newsletterStatusEnum = pgEnum("newsletter_status", [
  "ACTIVE",
  "UNSUBSCRIBED",
]);

// ============================================================
// IDENTITY, AUTH & RBAC
// ============================================================

export const roles = pgTable("roles", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: roleNameEnum("name").notNull().unique(),
  description: text("description").notNull(),
  permissions: jsonb("permissions").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: varchar("email", { length: 320 }).notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    displayName: varchar("display_name", { length: 120 }).notNull(),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "restrict" }),
    isActive: boolean("is_active").notNull().default(true),
    mfaEnabled: boolean("mfa_enabled").notNull().default(false),
    mfaSecretEncrypted: text("mfa_secret_encrypted"),
    preferences: jsonb("preferences")
      .$type<{
        defaultReadingMode?: "simple" | "technical";
        categories?: string[];
      }>()
      .notNull()
      .default({}),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("idx_users_role_id").on(table.roleId)]
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 128 }).notNull().unique(),
    mfaVerified: boolean("mfa_verified").notNull().default(false),
    ipAddress: varchar("ip_address", { length: 64 }),
    userAgent: varchar("user_agent", { length: 512 }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_sessions_user_id").on(table.userId),
    index("idx_sessions_expires_at").on(table.expiresAt),
  ]
);

// ============================================================
// SOURCES & RAW INGESTION
// ============================================================

export const sources = pgTable(
  "sources",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 160 }).notNull(),
    slug: varchar("slug", { length: 120 }).notNull().unique(),
    websiteUrl: text("website_url").notNull(),
    feedUrl: text("feed_url").notNull().unique(),
    sourceType: sourceTypeEnum("source_type").notNull().default("RSS"),
    categoryHint: varchar("category_hint", { length: 80 }),
    reliabilityTier: reliabilityTierEnum("reliability_tier")
      .notNull()
      .default("HIGH"),
    isActive: boolean("is_active").notNull().default(true),
    fetchIntervalMinutes: integer("fetch_interval_minutes").notNull().default(30),
    lastFetchedAt: timestamp("last_fetched_at", { withTimezone: true }),
    lastSuccessAt: timestamp("last_success_at", { withTimezone: true }),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("idx_sources_active").on(table.isActive)]
);

export const sourceFetchLogs = pgTable(
  "source_fetch_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    status: fetchStatusEnum("status").notNull(),
    itemsDiscovered: integer("items_discovered").notNull().default(0),
    itemsInserted: integer("items_inserted").notNull().default(0),
    itemsDeduplicated: integer("items_deduplicated").notNull().default(0),
    httpStatus: integer("http_status"),
    durationMs: integer("duration_ms").notNull().default(0),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    index("idx_fetch_logs_source_started").on(table.sourceId, table.startedAt),
  ]
);

export const rawArticles = pgTable(
  "raw_articles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    externalId: varchar("external_id", { length: 512 }),
    canonicalUrl: text("canonical_url").notNull().unique(),
    originalHeadline: text("original_headline").notNull(),
    normalizedHeadline: text("normalized_headline").notNull(),
    rawExcerpt: text("raw_excerpt").notNull().default(""),
    authorName: varchar("author_name", { length: 200 }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).defaultNow().notNull(),
    contentHash: varchar("content_hash", { length: 128 }).notNull(),
    processingStatus: editorialStatusEnum("processing_status")
      .notNull()
      .default("NORMALIZED"),
    processingError: text("processing_error"),
    retryCount: integer("retry_count").notNull().default(0),
    rawMetadata: jsonb("raw_metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_raw_articles_source").on(table.sourceId),
    index("idx_raw_articles_status").on(table.processingStatus),
    index("idx_raw_articles_norm_headline").on(table.normalizedHeadline),
  ]
);

// ============================================================
// TAXONOMY & EDITORIAL STORIES
// ============================================================

export const categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 80 }).notNull().unique(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  description: text("description").notNull(),
  accentColor: varchar("accent_color", { length: 16 }).notNull().default("#B6FF56"),
  displayOrder: integer("display_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const tags = pgTable("tags", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 80 }).notNull().unique(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export interface FactClassification {
  confirmedFacts: string[];
  reportedClaims: string[];
  aiAnalysis: string[];
}

export const stories = pgTable(
  "stories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 160 }).notNull().unique(),
    editorialHeadline: text("editorial_headline").notNull(),
    originalHeadline: text("original_headline").notNull(),
    shortSummary: text("short_summary").notNull(),
    fullExplanation: text("full_explanation").notNull(),
    simpleExplanation: text("simple_explanation").notNull(),
    technicalBreakdown: text("technical_breakdown").notNull(),
    whyItMatters: text("why_it_matters").notNull().default(""),
    whoIsAffected: text("who_is_affected").notNull().default(""),
    defensiveRecommendations: jsonb("defensive_recommendations")
      .$type<string[]>()
      .notNull()
      .default([]),
    factClassification: jsonb("fact_classification")
      .$type<FactClassification>()
      .notNull()
      .default({ confirmedFacts: [], reportedClaims: [], aiAnalysis: [] }),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    importanceScore: integer("importance_score").notNull().default(50),
    isBreaking: boolean("is_breaking").notNull().default(false),
    isFeatured: boolean("is_featured").notNull().default(false),
    editorialStatus: editorialStatusEnum("editorial_status")
      .notNull()
      .default("PENDING_REVIEW"),
    aiConfidence: integer("ai_confidence").notNull().default(0),
    aiProvider: varchar("ai_provider", { length: 80 }),
    aiModel: varchar("ai_model", { length: 120 }),
    validationWarnings: jsonb("validation_warnings")
      .$type<string[]>()
      .notNull()
      .default([]),
    authorAttribution: varchar("author_attribution", { length: 240 }),
    canonicalSourceUrl: text("canonical_source_url").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
    }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_stories_status_published").on(table.editorialStatus, table.publishedAt),
    index("idx_stories_category").on(table.categoryId),
    index("idx_stories_importance").on(table.importanceScore),
    index("idx_stories_breaking").on(table.isBreaking, table.editorialStatus),
  ]
);

export const storySources = pgTable(
  "story_sources",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storyId: uuid("story_id")
      .notNull()
      .references(() => stories.id, { onDelete: "cascade" }),
    rawArticleId: uuid("raw_article_id")
      .notNull()
      .references(() => rawArticles.id, { onDelete: "cascade" }),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    sourceUrl: text("source_url").notNull(),
    sourceTitle: text("source_title").notNull(),
    sourcePublishedAt: timestamp("source_published_at", { withTimezone: true }),
    isPrimary: boolean("is_primary").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_story_sources_pair").on(table.storyId, table.rawArticleId),
    index("idx_story_sources_story").on(table.storyId),
  ]
);

export const articleSummaries = pgTable(
  "article_summaries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storyId: uuid("story_id")
      .notNull()
      .references(() => stories.id, { onDelete: "cascade" }),
    mode: summaryModeEnum("mode").notNull(),
    content: text("content").notNull(),
    provider: varchar("provider", { length: 80 }).notNull(),
    model: varchar("model", { length: 120 }).notNull(),
    promptVersion: varchar("prompt_version", { length: 40 }).notNull().default("v1"),
    confidence: integer("confidence").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("idx_summaries_story_mode").on(table.storyId, table.mode)]
);

export const storyTags = pgTable(
  "story_tags",
  {
    storyId: uuid("story_id")
      .notNull()
      .references(() => stories.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.storyId, table.tagId] })]
);

export const storyEntities = pgTable(
  "story_entities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storyId: uuid("story_id")
      .notNull()
      .references(() => stories.id, { onDelete: "cascade" }),
    entityType: entityTypeEnum("entity_type").notNull(),
    entityValue: varchar("entity_value", { length: 240 }).notNull(),
    normalizedValue: varchar("normalized_value", { length: 240 }).notNull(),
    verifiedInSource: boolean("verified_in_source").notNull().default(false),
    confidence: integer("confidence").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_story_entities_story").on(table.storyId),
    index("idx_story_entities_type_val").on(table.entityType, table.normalizedValue),
  ]
);

export const editorialReviews = pgTable(
  "editorial_reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storyId: uuid("story_id")
      .notNull()
      .references(() => stories.id, { onDelete: "cascade" }),
    reviewerId: uuid("reviewer_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    fromStatus: editorialStatusEnum("from_status").notNull(),
    toStatus: editorialStatusEnum("to_status").notNull(),
    action: varchar("action", { length: 64 }).notNull(),
    notes: text("notes"),
    diffSnapshot: jsonb("diff_snapshot").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("idx_editorial_reviews_story").on(table.storyId)]
);

// ============================================================
// THREAT INTELLIGENCE & VULNERABILITIES
// ============================================================

export interface SourceRef {
  name: string;
  url: string;
  retrievedAt?: string;
}

export const vulnerabilities = pgTable(
  "vulnerabilities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    cveId: varchar("cve_id", { length: 32 }).notNull().unique(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    cvssV3Score: real("cvss_v3_score"),
    cvssV3Vector: varchar("cvss_v3_vector", { length: 128 }),
    severity: severityEnum("severity").notNull().default("UNKNOWN"),
    isKev: boolean("is_kev").notNull().default(false),
    kevDateAdded: timestamp("kev_date_added", { withTimezone: true }),
    kevDueDate: timestamp("kev_due_date", { withTimezone: true }),
    kevRansomwareUse: varchar("kev_ransomware_use", { length: 64 }),
    kevRequiredAction: text("kev_required_action"),
    affectedVendors: jsonb("affected_vendors").$type<string[]>().notNull().default([]),
    affectedProducts: jsonb("affected_products").$type<string[]>().notNull().default([]),
    cweIds: jsonb("cwe_ids").$type<string[]>().notNull().default([]),
    references: jsonb("references").$type<SourceRef[]>().notNull().default([]),
    sourceName: varchar("source_name", { length: 120 }).notNull(),
    sourceUrl: text("source_url").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    lastModifiedAt: timestamp("last_modified_at", { withTimezone: true }),
    syncedAt: timestamp("synced_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_vulns_kev_severity").on(table.isKev, table.severity),
    index("idx_vulns_published").on(table.publishedAt),
  ]
);

export const threatActors = pgTable("threat_actors", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  aliases: jsonb("aliases").$type<string[]>().notNull().default([]),
  originRegion: varchar("origin_region", { length: 120 }),
  motivation: varchar("motivation", { length: 120 }),
  targetSectors: jsonb("target_sectors").$type<string[]>().notNull().default([]),
  description: text("description").notNull(),
  attributionConfidence: confidenceLevelEnum("attribution_confidence")
    .notNull()
    .default("MEDIUM"),
  evidenceSummary: text("evidence_summary").notNull(),
  sourceReferences: jsonb("source_references").$type<SourceRef[]>().notNull().default([]),
  firstSeen: timestamp("first_seen", { withTimezone: true }),
  lastSeen: timestamp("last_seen", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const malwareFamilies = pgTable("malware_families", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  aliases: jsonb("aliases").$type<string[]>().notNull().default([]),
  malwareType: varchar("malware_type", { length: 80 }).notNull(),
  platforms: jsonb("platforms").$type<string[]>().notNull().default([]),
  description: text("description").notNull(),
  capabilities: jsonb("capabilities").$type<string[]>().notNull().default([]),
  confidence: confidenceLevelEnum("confidence").notNull().default("MEDIUM"),
  sourceReferences: jsonb("source_references").$type<SourceRef[]>().notNull().default([]),
  firstSeen: timestamp("first_seen", { withTimezone: true }),
  lastSeen: timestamp("last_seen", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const campaigns = pgTable("campaigns", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  name: varchar("name", { length: 200 }).notNull(),
  description: text("description").notNull(),
  threatActorId: uuid("threat_actor_id").references(() => threatActors.id, {
    onDelete: "set null",
  }),
  status: varchar("status", { length: 32 }).notNull().default("MONITORING"),
  targetSectors: jsonb("target_sectors").$type<string[]>().notNull().default([]),
  confidence: confidenceLevelEnum("confidence").notNull().default("MEDIUM"),
  evidenceSummary: text("evidence_summary").notNull(),
  sourceReferences: jsonb("source_references").$type<SourceRef[]>().notNull().default([]),
  firstObservedAt: timestamp("first_observed_at", { withTimezone: true }),
  lastObservedAt: timestamp("last_observed_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const techniques = pgTable("techniques", {
  id: uuid("id").defaultRandom().primaryKey(),
  mitreId: varchar("mitre_id", { length: 32 }).notNull().unique(),
  name: varchar("name", { length: 200 }).notNull(),
  tactic: varchar("tactic", { length: 120 }).notNull(),
  description: text("description").notNull(),
  platforms: jsonb("platforms").$type<string[]>().notNull().default([]),
  detectionGuidance: text("detection_guidance").notNull().default(""),
  mitreUrl: text("mitre_url").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const indicators = pgTable(
  "indicators",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    iocType: iocTypeEnum("ioc_type").notNull(),
    value: varchar("value", { length: 512 }).notNull(),
    threatActorId: uuid("threat_actor_id").references(() => threatActors.id, {
      onDelete: "set null",
    }),
    malwareFamilyId: uuid("malware_family_id").references(
      () => malwareFamilies.id,
      { onDelete: "set null" }
    ),
    campaignId: uuid("campaign_id").references(() => campaigns.id, {
      onDelete: "set null",
    }),
    validationStatus: iocValidationStatusEnum("validation_status")
      .notNull()
      .default("REPORTED"),
    confidence: confidenceLevelEnum("confidence").notNull().default("MEDIUM"),
    sourceName: varchar("source_name", { length: 160 }).notNull(),
    sourceUrl: text("source_url").notNull(),
    firstObservedAt: timestamp("first_observed_at", { withTimezone: true }).notNull(),
    lastObservedAt: timestamp("last_observed_at", { withTimezone: true }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_indicators_type_value").on(table.iocType, table.value),
    index("idx_indicators_status").on(table.validationStatus),
  ]
);

// ============================================================
// BRIEFINGS, READER INTERACTIONS & AUDIT GOVERNANCE
// ============================================================

export interface BriefingSection {
  heading: string;
  items: Array<{
    storyId: string;
    slug: string;
    headline: string;
    summary: string;
    sourceUrl: string;
    importanceScore: number;
  }>;
}

export const briefings = pgTable(
  "briefings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 140 }).notNull().unique(),
    briefingType: briefingTypeEnum("briefing_type").notNull(),
    title: text("title").notNull(),
    periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
    periodEnd: timestamp("period_end", { withTimezone: true }).notNull(),
    executiveSummary: text("executive_summary").notNull(),
    sections: jsonb("sections").$type<BriefingSection[]>().notNull().default([]),
    storyIds: jsonb("story_ids").$type<string[]>().notNull().default([]),
    status: editorialStatusEnum("status").notNull().default("PENDING_REVIEW"),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
    }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_briefings_type_status").on(table.briefingType, table.status),
  ]
);

export const bookmarks = pgTable(
  "bookmarks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    storyId: uuid("story_id")
      .notNull()
      .references(() => stories.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("uq_bookmarks_user_story").on(table.userId, table.storyId)]
);

export const readingHistory = pgTable(
  "reading_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    storyId: uuid("story_id")
      .notNull()
      .references(() => stories.id, { onDelete: "cascade" }),
    readMode: varchar("read_mode", { length: 24 }).notNull().default("simple"),
    lastReadAt: timestamp("last_read_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_reading_history_user_story").on(table.userId, table.storyId),
  ]
);

export const correctionReports = pgTable(
  "correction_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storyId: uuid("story_id")
      .notNull()
      .references(() => stories.id, { onDelete: "cascade" }),
    reporterEmail: varchar("reporter_email", { length: 320 }),
    issueType: varchar("issue_type", { length: 64 }).notNull(),
    description: text("description").notNull(),
    status: varchar("status", { length: 32 }).notNull().default("OPEN"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("idx_corrections_story").on(table.storyId)]
);

export const newsletterSubscriptions = pgTable("newsletter_subscriptions", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  cadence: newsletterCadenceEnum("cadence").notNull().default("DAILY"),
  status: newsletterStatusEnum("status").notNull().default("ACTIVE"),
  unsubscribeToken: varchar("unsubscribe_token", { length: 128 }).notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    actorEmail: varchar("actor_email", { length: 320 }),
    action: varchar("action", { length: 120 }).notNull(),
    resourceType: varchar("resource_type", { length: 80 }).notNull(),
    resourceId: varchar("resource_id", { length: 120 }),
    ipAddress: varchar("ip_address", { length: 64 }),
    userAgent: varchar("user_agent", { length: 512 }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_audit_logs_created").on(table.createdAt),
    index("idx_audit_logs_actor").on(table.actorId),
  ]
);
