import { z } from "zod";

export const RegisterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(320),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters")
    .max(128, "Password is too long"),
  displayName: z.string().trim().min(2, "Display name is required").max(120),
});

export const LoginSchema = z.object({
  email: z.string().trim().email("Valid email required").max(320),
  password: z.string().min(1, "Password is required").max(128),
});

export const NewsletterSubscribeSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(320),
  cadence: z.enum(["DAILY", "WEEKLY", "BOTH"]).default("DAILY"),
});

export const AskAiSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, "Ask a specific question (at least 3 characters)")
    .max(500, "Question must be 500 characters or fewer"),
});

export const CorrectionReportSchema = z.object({
  reporterEmail: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .max(320)
    .optional()
    .or(z.literal("")),
  issueType: z.enum([
    "FACTUAL_ERROR",
    "ATTRIBUTION_MISSING",
    "CVE_INACCURACY",
    "OUTDATED_STATUS",
    "OTHER",
  ]),
  description: z
    .string()
    .trim()
    .min(10, "Please provide at least 10 characters describing the issue")
    .max(2000),
});

export const BookmarkToggleSchema = z.object({
  storyId: z.string().uuid("Valid story ID is required"),
});

export const ReadingHistorySchema = z.object({
  storyId: z.string().uuid("Valid story ID is required"),
  readMode: z.enum(["simple", "technical"]).default("simple"),
});

export const AiArticleOutputSchema = z.object({
  editorialHeadline: z.string().trim().min(8).max(240),
  shortSummary: z.string().trim().min(20).max(600),
  fullExplanation: z.string().trim().min(30).max(6000),
  simpleExplanation: z.string().trim().min(20).max(3000),
  technicalBreakdown: z.string().trim().min(20).max(4000),
  whyItMatters: z.string().trim().min(10).max(1200),
  whoIsAffected: z.string().trim().min(3).max(1200),
  categorySlug: z.enum([
    "vulnerabilities-zero-days",
    "ransomware-extortion",
    "nation-state-apt",
    "malware-threats",
    "data-breaches",
    "cloud-identity",
    "research-defense",
    "policy-regulation",
  ]),
  tags: z.array(z.string().trim().min(2).max(48)).max(8).default([]),
  cves: z
    .array(z.string().trim().regex(/^CVE-\d{4}-\d{4,}$/i))
    .max(20)
    .default([]),
  threatActors: z.array(z.string().trim().min(2).max(100)).max(10).default([]),
  malwareFamilies: z.array(z.string().trim().min(2).max(100)).max(10).default([]),
  vendors: z.array(z.string().trim().min(2).max(100)).max(10).default([]),
  products: z.array(z.string().trim().min(2).max(100)).max(10).default([]),
  defensiveRecommendations: z.array(z.string().trim().min(6).max(400)).max(8).default([]),
  confirmedFacts: z.array(z.string().trim().min(5).max(400)).max(8).default([]),
  reportedClaims: z.array(z.string().trim().min(5).max(400)).max(8).default([]),
  aiAnalysis: z.array(z.string().trim().min(5).max(400)).max(8).default([]),
  importanceScore: z.number().int().min(0).max(100),
  confidenceScore: z.number().int().min(0).max(100),
});

export type AiArticleOutput = z.infer<typeof AiArticleOutputSchema>;
