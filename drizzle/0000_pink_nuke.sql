CREATE TYPE "public"."briefing_type" AS ENUM('DAILY', 'WEEKLY');--> statement-breakpoint
CREATE TYPE "public"."confidence_level" AS ENUM('HIGH', 'MEDIUM', 'LOW', 'UNVERIFIED');--> statement-breakpoint
CREATE TYPE "public"."editorial_status" AS ENUM('DISCOVERED', 'FETCHED', 'NORMALIZED', 'PROCESSING', 'AI_READY', 'PENDING_REVIEW', 'NEEDS_REVISION', 'APPROVED', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED', 'REJECTED');--> statement-breakpoint
CREATE TYPE "public"."entity_type" AS ENUM('CVE', 'THREAT_ACTOR', 'MALWARE', 'VENDOR', 'PRODUCT', 'SECTOR', 'TECHNIQUE', 'CAMPAIGN');--> statement-breakpoint
CREATE TYPE "public"."fetch_status" AS ENUM('SUCCESS', 'PARTIAL', 'FAILED');--> statement-breakpoint
CREATE TYPE "public"."ioc_type" AS ENUM('IP', 'DOMAIN', 'URL', 'SHA256', 'MD5', 'EMAIL', 'CVE');--> statement-breakpoint
CREATE TYPE "public"."ioc_validation_status" AS ENUM('VERIFIED', 'REPORTED', 'EXPIRED', 'REVOKED');--> statement-breakpoint
CREATE TYPE "public"."newsletter_cadence" AS ENUM('DAILY', 'WEEKLY', 'BOTH');--> statement-breakpoint
CREATE TYPE "public"."newsletter_status" AS ENUM('ACTIVE', 'UNSUBSCRIBED');--> statement-breakpoint
CREATE TYPE "public"."reliability_tier" AS ENUM('OFFICIAL', 'HIGH', 'STANDARD', 'COMMUNITY');--> statement-breakpoint
CREATE TYPE "public"."role_name" AS ENUM('SUPER_ADMIN', 'ADMIN', 'EDITOR', 'ANALYST', 'READER');--> statement-breakpoint
CREATE TYPE "public"."severity_level" AS ENUM('CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'UNKNOWN');--> statement-breakpoint
CREATE TYPE "public"."source_type" AS ENUM('RSS', 'ATOM', 'API', 'ADVISORY', 'VENDOR_BLOG');--> statement-breakpoint
CREATE TYPE "public"."summary_mode" AS ENUM('SIMPLE', 'TECHNICAL', 'EXECUTIVE');--> statement-breakpoint
CREATE TABLE "article_summaries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"story_id" uuid NOT NULL,
	"mode" "summary_mode" NOT NULL,
	"content" text NOT NULL,
	"provider" varchar(80) NOT NULL,
	"model" varchar(120) NOT NULL,
	"prompt_version" varchar(40) DEFAULT 'v1' NOT NULL,
	"confidence" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid,
	"actor_email" varchar(320),
	"action" varchar(120) NOT NULL,
	"resource_type" varchar(80) NOT NULL,
	"resource_id" varchar(120),
	"ip_address" varchar(64),
	"user_agent" varchar(512),
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bookmarks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"story_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "briefings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(140) NOT NULL,
	"briefing_type" "briefing_type" NOT NULL,
	"title" text NOT NULL,
	"period_start" timestamp with time zone NOT NULL,
	"period_end" timestamp with time zone NOT NULL,
	"executive_summary" text NOT NULL,
	"sections" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"story_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" "editorial_status" DEFAULT 'PENDING_REVIEW' NOT NULL,
	"approved_by" uuid,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "briefings_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(120) NOT NULL,
	"name" varchar(200) NOT NULL,
	"description" text NOT NULL,
	"threat_actor_id" uuid,
	"status" varchar(32) DEFAULT 'MONITORING' NOT NULL,
	"target_sectors" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"confidence" "confidence_level" DEFAULT 'MEDIUM' NOT NULL,
	"evidence_summary" text NOT NULL,
	"source_references" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"first_observed_at" timestamp with time zone,
	"last_observed_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "campaigns_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(80) NOT NULL,
	"slug" varchar(80) NOT NULL,
	"description" text NOT NULL,
	"accent_color" varchar(16) DEFAULT '#B6FF56' NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "categories_name_unique" UNIQUE("name"),
	CONSTRAINT "categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "correction_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"story_id" uuid NOT NULL,
	"reporter_email" varchar(320),
	"issue_type" varchar(64) NOT NULL,
	"description" text NOT NULL,
	"status" varchar(32) DEFAULT 'OPEN' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "editorial_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"story_id" uuid NOT NULL,
	"reviewer_id" uuid NOT NULL,
	"from_status" "editorial_status" NOT NULL,
	"to_status" "editorial_status" NOT NULL,
	"action" varchar(64) NOT NULL,
	"notes" text,
	"diff_snapshot" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "indicators" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ioc_type" "ioc_type" NOT NULL,
	"value" varchar(512) NOT NULL,
	"threat_actor_id" uuid,
	"malware_family_id" uuid,
	"campaign_id" uuid,
	"validation_status" "ioc_validation_status" DEFAULT 'REPORTED' NOT NULL,
	"confidence" "confidence_level" DEFAULT 'MEDIUM' NOT NULL,
	"source_name" varchar(160) NOT NULL,
	"source_url" text NOT NULL,
	"first_observed_at" timestamp with time zone NOT NULL,
	"last_observed_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "malware_families" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(120) NOT NULL,
	"name" varchar(160) NOT NULL,
	"aliases" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"malware_type" varchar(80) NOT NULL,
	"platforms" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"description" text NOT NULL,
	"capabilities" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"confidence" "confidence_level" DEFAULT 'MEDIUM' NOT NULL,
	"source_references" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"first_seen" timestamp with time zone,
	"last_seen" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "malware_families_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "newsletter_subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(320) NOT NULL,
	"cadence" "newsletter_cadence" DEFAULT 'DAILY' NOT NULL,
	"status" "newsletter_status" DEFAULT 'ACTIVE' NOT NULL,
	"unsubscribe_token" varchar(128) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "newsletter_subscriptions_email_unique" UNIQUE("email"),
	CONSTRAINT "newsletter_subscriptions_unsubscribe_token_unique" UNIQUE("unsubscribe_token")
);
--> statement-breakpoint
CREATE TABLE "raw_articles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_id" uuid NOT NULL,
	"external_id" varchar(512),
	"canonical_url" text NOT NULL,
	"original_headline" text NOT NULL,
	"normalized_headline" text NOT NULL,
	"raw_excerpt" text DEFAULT '' NOT NULL,
	"author_name" varchar(200),
	"published_at" timestamp with time zone,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL,
	"content_hash" varchar(128) NOT NULL,
	"processing_status" "editorial_status" DEFAULT 'NORMALIZED' NOT NULL,
	"processing_error" text,
	"retry_count" integer DEFAULT 0 NOT NULL,
	"raw_metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "raw_articles_canonical_url_unique" UNIQUE("canonical_url")
);
--> statement-breakpoint
CREATE TABLE "reading_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"story_id" uuid NOT NULL,
	"read_mode" varchar(24) DEFAULT 'simple' NOT NULL,
	"last_read_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" "role_name" NOT NULL,
	"description" text NOT NULL,
	"permissions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roles_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" varchar(128) NOT NULL,
	"mfa_verified" boolean DEFAULT false NOT NULL,
	"ip_address" varchar(64),
	"user_agent" varchar(512),
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "source_fetch_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_id" uuid NOT NULL,
	"status" "fetch_status" NOT NULL,
	"items_discovered" integer DEFAULT 0 NOT NULL,
	"items_inserted" integer DEFAULT 0 NOT NULL,
	"items_deduplicated" integer DEFAULT 0 NOT NULL,
	"http_status" integer,
	"duration_ms" integer DEFAULT 0 NOT NULL,
	"error_message" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(160) NOT NULL,
	"slug" varchar(120) NOT NULL,
	"website_url" text NOT NULL,
	"feed_url" text NOT NULL,
	"source_type" "source_type" DEFAULT 'RSS' NOT NULL,
	"category_hint" varchar(80),
	"reliability_tier" "reliability_tier" DEFAULT 'HIGH' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"fetch_interval_minutes" integer DEFAULT 30 NOT NULL,
	"last_fetched_at" timestamp with time zone,
	"last_success_at" timestamp with time zone,
	"last_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sources_slug_unique" UNIQUE("slug"),
	CONSTRAINT "sources_feed_url_unique" UNIQUE("feed_url")
);
--> statement-breakpoint
CREATE TABLE "stories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(160) NOT NULL,
	"editorial_headline" text NOT NULL,
	"original_headline" text NOT NULL,
	"short_summary" text NOT NULL,
	"full_explanation" text NOT NULL,
	"simple_explanation" text NOT NULL,
	"technical_breakdown" text NOT NULL,
	"why_it_matters" text DEFAULT '' NOT NULL,
	"who_is_affected" text DEFAULT '' NOT NULL,
	"defensive_recommendations" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"fact_classification" jsonb DEFAULT '{"confirmedFacts":[],"reportedClaims":[],"aiAnalysis":[]}'::jsonb NOT NULL,
	"category_id" uuid,
	"importance_score" integer DEFAULT 50 NOT NULL,
	"is_breaking" boolean DEFAULT false NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"editorial_status" "editorial_status" DEFAULT 'PENDING_REVIEW' NOT NULL,
	"ai_confidence" integer DEFAULT 0 NOT NULL,
	"ai_provider" varchar(80),
	"ai_model" varchar(120),
	"validation_warnings" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"author_attribution" varchar(240),
	"canonical_source_url" text NOT NULL,
	"published_at" timestamp with time zone,
	"scheduled_for" timestamp with time zone,
	"approved_by" uuid,
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "stories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "story_entities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"story_id" uuid NOT NULL,
	"entity_type" "entity_type" NOT NULL,
	"entity_value" varchar(240) NOT NULL,
	"normalized_value" varchar(240) NOT NULL,
	"verified_in_source" boolean DEFAULT false NOT NULL,
	"confidence" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "story_sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"story_id" uuid NOT NULL,
	"raw_article_id" uuid NOT NULL,
	"source_id" uuid NOT NULL,
	"source_url" text NOT NULL,
	"source_title" text NOT NULL,
	"source_published_at" timestamp with time zone,
	"is_primary" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "story_tags" (
	"story_id" uuid NOT NULL,
	"tag_id" uuid NOT NULL,
	CONSTRAINT "story_tags_story_id_tag_id_pk" PRIMARY KEY("story_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "tags" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(80) NOT NULL,
	"slug" varchar(80) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tags_name_unique" UNIQUE("name"),
	CONSTRAINT "tags_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "techniques" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mitre_id" varchar(32) NOT NULL,
	"name" varchar(200) NOT NULL,
	"tactic" varchar(120) NOT NULL,
	"description" text NOT NULL,
	"platforms" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"detection_guidance" text DEFAULT '' NOT NULL,
	"mitre_url" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "techniques_mitre_id_unique" UNIQUE("mitre_id")
);
--> statement-breakpoint
CREATE TABLE "threat_actors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(120) NOT NULL,
	"name" varchar(160) NOT NULL,
	"aliases" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"origin_region" varchar(120),
	"motivation" varchar(120),
	"target_sectors" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"description" text NOT NULL,
	"attribution_confidence" "confidence_level" DEFAULT 'MEDIUM' NOT NULL,
	"evidence_summary" text NOT NULL,
	"source_references" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"first_seen" timestamp with time zone,
	"last_seen" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "threat_actors_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(320) NOT NULL,
	"password_hash" text NOT NULL,
	"display_name" varchar(120) NOT NULL,
	"role_id" uuid NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"mfa_enabled" boolean DEFAULT false NOT NULL,
	"mfa_secret_encrypted" text,
	"preferences" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "vulnerabilities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cve_id" varchar(32) NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"cvss_v3_score" real,
	"cvss_v3_vector" varchar(128),
	"severity" "severity_level" DEFAULT 'UNKNOWN' NOT NULL,
	"is_kev" boolean DEFAULT false NOT NULL,
	"kev_date_added" timestamp with time zone,
	"kev_due_date" timestamp with time zone,
	"kev_ransomware_use" varchar(64),
	"kev_required_action" text,
	"affected_vendors" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"affected_products" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"cwe_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"references" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"source_name" varchar(120) NOT NULL,
	"source_url" text NOT NULL,
	"published_at" timestamp with time zone,
	"last_modified_at" timestamp with time zone,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vulnerabilities_cve_id_unique" UNIQUE("cve_id")
);
--> statement-breakpoint
ALTER TABLE "article_summaries" ADD CONSTRAINT "article_summaries_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "briefings" ADD CONSTRAINT "briefings_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_threat_actor_id_threat_actors_id_fk" FOREIGN KEY ("threat_actor_id") REFERENCES "public"."threat_actors"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "correction_reports" ADD CONSTRAINT "correction_reports_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "editorial_reviews" ADD CONSTRAINT "editorial_reviews_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "editorial_reviews" ADD CONSTRAINT "editorial_reviews_reviewer_id_users_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indicators" ADD CONSTRAINT "indicators_threat_actor_id_threat_actors_id_fk" FOREIGN KEY ("threat_actor_id") REFERENCES "public"."threat_actors"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indicators" ADD CONSTRAINT "indicators_malware_family_id_malware_families_id_fk" FOREIGN KEY ("malware_family_id") REFERENCES "public"."malware_families"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indicators" ADD CONSTRAINT "indicators_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "raw_articles" ADD CONSTRAINT "raw_articles_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_history" ADD CONSTRAINT "reading_history_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_history" ADD CONSTRAINT "reading_history_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "source_fetch_logs" ADD CONSTRAINT "source_fetch_logs_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stories" ADD CONSTRAINT "stories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stories" ADD CONSTRAINT "stories_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_entities" ADD CONSTRAINT "story_entities_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_sources" ADD CONSTRAINT "story_sources_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_sources" ADD CONSTRAINT "story_sources_raw_article_id_raw_articles_id_fk" FOREIGN KEY ("raw_article_id") REFERENCES "public"."raw_articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_sources" ADD CONSTRAINT "story_sources_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_tags" ADD CONSTRAINT "story_tags_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "story_tags" ADD CONSTRAINT "story_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_summaries_story_mode" ON "article_summaries" USING btree ("story_id","mode");--> statement-breakpoint
CREATE INDEX "idx_audit_logs_created" ON "audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_audit_logs_actor" ON "audit_logs" USING btree ("actor_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_bookmarks_user_story" ON "bookmarks" USING btree ("user_id","story_id");--> statement-breakpoint
CREATE INDEX "idx_briefings_type_status" ON "briefings" USING btree ("briefing_type","status");--> statement-breakpoint
CREATE INDEX "idx_corrections_story" ON "correction_reports" USING btree ("story_id");--> statement-breakpoint
CREATE INDEX "idx_editorial_reviews_story" ON "editorial_reviews" USING btree ("story_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_indicators_type_value" ON "indicators" USING btree ("ioc_type","value");--> statement-breakpoint
CREATE INDEX "idx_indicators_status" ON "indicators" USING btree ("validation_status");--> statement-breakpoint
CREATE INDEX "idx_raw_articles_source" ON "raw_articles" USING btree ("source_id");--> statement-breakpoint
CREATE INDEX "idx_raw_articles_status" ON "raw_articles" USING btree ("processing_status");--> statement-breakpoint
CREATE INDEX "idx_raw_articles_norm_headline" ON "raw_articles" USING btree ("normalized_headline");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_reading_history_user_story" ON "reading_history" USING btree ("user_id","story_id");--> statement-breakpoint
CREATE INDEX "idx_sessions_user_id" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_sessions_expires_at" ON "sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "idx_fetch_logs_source_started" ON "source_fetch_logs" USING btree ("source_id","started_at");--> statement-breakpoint
CREATE INDEX "idx_sources_active" ON "sources" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "idx_stories_status_published" ON "stories" USING btree ("editorial_status","published_at");--> statement-breakpoint
CREATE INDEX "idx_stories_category" ON "stories" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "idx_stories_importance" ON "stories" USING btree ("importance_score");--> statement-breakpoint
CREATE INDEX "idx_stories_breaking" ON "stories" USING btree ("is_breaking","editorial_status");--> statement-breakpoint
CREATE INDEX "idx_story_entities_story" ON "story_entities" USING btree ("story_id");--> statement-breakpoint
CREATE INDEX "idx_story_entities_type_val" ON "story_entities" USING btree ("entity_type","normalized_value");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_story_sources_pair" ON "story_sources" USING btree ("story_id","raw_article_id");--> statement-breakpoint
CREATE INDEX "idx_story_sources_story" ON "story_sources" USING btree ("story_id");--> statement-breakpoint
CREATE INDEX "idx_users_role_id" ON "users" USING btree ("role_id");--> statement-breakpoint
CREATE INDEX "idx_vulns_kev_severity" ON "vulnerabilities" USING btree ("is_kev","severity");--> statement-breakpoint
CREATE INDEX "idx_vulns_published" ON "vulnerabilities" USING btree ("published_at");