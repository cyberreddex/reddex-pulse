"use client";

import * as React from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import {
  Bookmark,
  BookmarkCheck,
  Share2,
  Link2,
  ExternalLink,
  Sparkles,
  Flag,
  ShieldCheck,
  Terminal,
  BookOpen,
  Send,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { ScrambleText } from "@/components/ui/scramble-text";
import { StoryCoverArt } from "@/components/news/story-cover-art";
import { GlossaryText } from "@/components/news/glossary-text";
import { AudioBriefingPlayer } from "@/components/news/audio-briefing-player";
import { CopySocAlertButton } from "@/components/news/copy-soc-alert-button";
import { useToast } from "@/components/ui/toast";
import { formatUtcTimestamp } from "@/lib/utils";
import type { FactClassification } from "@/lib/db/schema";

export interface ArticleReaderProps {
  story: {
    id: string;
    slug: string;
    editorialHeadline: string;
    originalHeadline: string;
    shortSummary: string;
    fullExplanation: string;
    simpleExplanation: string;
    technicalBreakdown: string;
    whyItMatters: string;
    whoIsAffected: string;
    defensiveRecommendations: string[];
    factClassification: FactClassification;
    importanceScore: number;
    isBreaking: boolean;
    authorAttribution: string | null;
    canonicalSourceUrl: string;
    publishedAt: string | null;
    updatedAt: string;
    category: { name: string; slug: string } | null;
    sources: Array<{
      id: string;
      sourceUrl: string;
      sourceTitle: string;
      sourceName: string;
      reliabilityTier: string;
      sourcePublishedAt: string | null;
      isPrimary: boolean;
    }>;
    entities: Array<{
      id: string;
      entityType: string;
      entityValue: string;
      verifiedInSource: boolean;
    }>;
    tags: Array<{ id: string; name: string; slug: string }>;
    related: Array<{
      id: string;
      slug: string;
      editorialHeadline: string;
      shortSummary: string;
      publishedAt: string | null;
      importanceScore: number;
    }>;
  };
  initialBookmarked?: boolean;
}

export function ArticleReader({
  story,
  initialBookmarked = false,
}: ArticleReaderProps) {
  const { pushToast } = useToast();
  const prefersReduced = useReducedMotion();
  const [mode, setMode] = React.useState<"simple" | "technical">("simple");
  const [bookmarked, setBookmarked] = React.useState(initialBookmarked);
  const [bookmarkBusy, setBookmarkBusy] = React.useState(false);
  const [scrollPct, setScrollPct] = React.useState(0);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  React.useEffect(() => {
    return scrollYProgress.on("change", (v) => {
      setScrollPct(Math.round(v * 100));
    });
  }, [scrollYProgress]);

  const wordCount = React.useMemo(() => {
    const text = `${story.shortSummary} ${story.fullExplanation} ${story.simpleExplanation} ${story.technicalBreakdown}`;
    return text.trim().split(/\s+/).filter(Boolean).length;
  }, [story]);
  const readMinutes = Math.max(1, Math.round(wordCount / 220));

  // Ask AI state
  const [askOpen, setAskOpen] = React.useState(false);
  const [question, setQuestion] = React.useState("");
  const [asking, setAsking] = React.useState(false);
  const [aiAnswers, setAiAnswers] = React.useState<
    Array<{ q: string; a: string; provider: string }>
  >([]);

  // Correction modal state
  const [correctionOpen, setCorrectionOpen] = React.useState(false);
  const [issueType, setIssueType] = React.useState("FACTUAL_ERROR");
  const [reporterEmail, setReporterEmail] = React.useState("");
  const [correctionDesc, setCorrectionDesc] = React.useState("");
  const [submittingCorrection, setSubmittingCorrection] = React.useState(false);

  // Record reading history quietly for signed-in readers
  React.useEffect(() => {
    void fetch("/api/reading-history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storyId: story.id, readMode: mode }),
    }).catch(() => {});
  }, [story.id, mode]);

  const handleToggleBookmark = async () => {
    setBookmarkBusy(true);
    try {
      const res = bookmarked
        ? await fetch(`/api/bookmarks?storyId=${encodeURIComponent(story.id)}`, {
            method: "DELETE",
          })
        : await fetch("/api/bookmarks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ storyId: story.id }),
          });

      if (res.status === 401) {
        pushToast({
          title: "Sign in to save bookmarks",
          description: "Create a free reader account under Account to sync bookmarks.",
          variant: "info",
        });
        return;
      }
      if (!res.ok) throw new Error("Bookmark request failed");
      setBookmarked(!bookmarked);
      pushToast({
        title: !bookmarked ? "Saved to bookmarks" : "Removed from bookmarks",
        variant: "success",
      });
    } catch {
      pushToast({
        title: "Could not update bookmark",
        variant: "error",
      });
    } finally {
      setBookmarkBusy(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      pushToast({ title: "Canonical link copied to clipboard", variant: "success" });
    } catch {
      pushToast({ title: "Copy failed", description: window.location.href, variant: "info" });
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: story.editorialHeadline,
          text: story.shortSummary,
          url: window.location.href,
        });
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    await handleCopyLink();
  };

  const handleAskAi = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (q.length < 3) return;
    setAsking(true);
    try {
      const res = await fetch(`/api/stories/${encodeURIComponent(story.slug)}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const json = (await res.json()) as {
        data?: { answer: string; provider: string; model: string };
        error?: { message: string };
      };
      if (!res.ok || !json.data) {
        pushToast({
          title: "AI Q&A unavailable",
          description: json.error?.message ?? "Please try again.",
          variant: "error",
        });
        return;
      }
      setAiAnswers((prev) => [
        ...prev,
        { q, a: json.data!.answer, provider: `${json.data!.provider} (${json.data!.model})` },
      ]);
      setQuestion("");
    } catch {
      pushToast({ title: "Network error querying AI assistant", variant: "error" });
    } finally {
      setAsking(false);
    }
  };

  const handleSubmitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingCorrection(true);
    try {
      const res = await fetch(
        `/api/stories/${encodeURIComponent(story.slug)}/corrections`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            issueType,
            reporterEmail,
            description: correctionDesc,
          }),
        }
      );
      const json = (await res.json()) as { error?: { message: string } };
      if (!res.ok) {
        pushToast({
          title: "Could not submit correction",
          description: json.error?.message ?? "Please check your details.",
          variant: "error",
        });
        return;
      }
      setCorrectionOpen(false);
      setCorrectionDesc("");
      setReporterEmail("");
      pushToast({
        title: "Correction report logged",
        description: "Your report has been logged for automated source verification and correction tracking.",
        variant: "success",
      });
    } catch {
      pushToast({ title: "Network error submitting correction", variant: "error" });
    } finally {
      setSubmittingCorrection(false);
    }
  };

  const cves = story.entities.filter((e) => e.entityType === "CVE");

  return (
    <>
      {/* Sticky Telemetry HUD & Scroll Laser */}
      <div className="sticky top-16 z-30 border-b border-[#1D2833] bg-[#080B0D]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3 font-mono text-[11px] text-[#A6AFBA]">
            <span className="inline-flex shrink-0 items-center gap-1 text-[#B6FF56]">
              <Clock className="h-3 w-3" aria-hidden="true" />
              <span>{readMinutes}m read</span>
            </span>
            <span className="hidden sm:inline text-[#2A3948]">|</span>
            <span className="hidden sm:inline truncate text-[#F4F7F8]">
              {story.editorialHeadline}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="font-mono text-[10px] text-[#6E7B8A]">
              {scrollPct}%
            </span>
            <div
              role="tablist"
              aria-label="Quick reading mode switcher"
              className="relative inline-flex rounded-[2px] border border-[#243240] bg-[#0E1318] p-0.5"
            >
              {(["simple", "technical"] as const).map((m) => {
                const active = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMode(m)}
                    className={`relative z-10 px-2.5 py-0.5 font-mono text-[10px] font-semibold transition-colors cursor-pointer ${
                      active ? "text-[#080B0D]" : "text-[#A6AFBA] hover:text-[#F4F7F8]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="hud-mode-pill"
                        transition={
                          prefersReduced
                            ? { duration: 0 }
                            : { type: "spring", duration: 0.28, bounce: 0.1 }
                        }
                        className={`absolute inset-0 -z-10 rounded-[2px] ${
                          m === "simple" ? "bg-[#B6FF56]" : "bg-[#36D9E8]"
                        }`}
                      />
                    )}
                    {m === "simple" ? "SIMPLE" : "TECH"}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setAskOpen((v) => !v)}
              className="inline-flex h-6 items-center gap-1 rounded-[2px] border border-[#36D9E8]/40 bg-[#36D9E8]/10 px-2 font-mono text-[10px] font-semibold text-[#36D9E8] hover:bg-[#36D9E8]/20 cursor-pointer"
            >
              <Sparkles className="h-3 w-3" />
              <span className="hidden sm:inline">Ask AI</span>
            </button>
          </div>
        </div>

        {/* Razor-thin GPU-accelerated scroll progress laser */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: prefersReduced ? scrollYProgress : smoothProgress }}
          className="h-[2px] w-full origin-left bg-[#B6FF56]"
        />
      </div>

      <article className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Bespoke Generative Cover Banner */}
        <div className="mb-8 overflow-hidden rounded-[3px] border border-[#1D2833]">
          <StoryCoverArt
            slug={story.slug}
            categorySlug={story.category?.slug}
            categoryName={story.category?.name}
            importanceScore={story.importanceScore}
            isBreaking={story.isBreaking}
            cves={cves.map((c) => c.entityValue)}
            variant="hero"
          />
        </div>
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 font-mono text-xs text-[#6E7B8A]">
        <Link href="/" className="hover:text-[#F4F7F8]">
          Home
        </Link>
        <span>/</span>
        <Link href="/news" className="hover:text-[#F4F7F8]">
          News
        </Link>
        {story.category && (
          <>
            <span>/</span>
            <Link
              href={`/category/${story.category.slug}`}
              className="text-[#36D9E8] hover:underline"
            >
              {story.category.name}
            </Link>
          </>
        )}
      </nav>

      {/* Header */}
      <header className="space-y-4 border-b border-[#1D2833] pb-8">
        <div className="flex flex-wrap items-center gap-2">
          {story.isBreaking && <Badge tone="critical">BREAKING</Badge>}
          {story.category && <Badge tone="cyan">{story.category.name}</Badge>}
          <Badge tone="accent">
            <ScrambleText text={`IMPORTANCE ${story.importanceScore}/100`} />
          </Badge>
          {cves.map((c) => (
            <Link key={c.id} href={`/vulnerabilities/${c.entityValue}`}>
              <Badge tone="critical" className="hover:bg-[#FF555D]/25">
                <ScrambleText text={c.entityValue} />
              </Badge>
            </Link>
          ))}
        </div>

        <h1 className="font-display text-3xl font-bold leading-tight text-[#F4F7F8] sm:text-4xl lg:text-[42px]">
          {story.editorialHeadline}
        </h1>

        <p className="max-w-3xl text-lg leading-relaxed text-[#A6AFBA]">
          {story.shortSummary}
        </p>

        {/* Meta strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 text-xs text-[#A6AFBA]">
          <div className="flex flex-wrap items-center gap-4 font-mono">
            <span>
              Attribution:{" "}
              <strong className="text-[#F4F7F8]">
                {story.authorAttribution ?? "Verified Primary Source"}
              </strong>
            </span>
            <span>Published: {formatUtcTimestamp(story.publishedAt)}</span>
            <span>Updated: {formatUtcTimestamp(story.updatedAt)}</span>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2 pt-3">
          <Button
            size="sm"
            variant={bookmarked ? "primary" : "secondary"}
            loading={bookmarkBusy}
            onClick={handleToggleBookmark}
          >
            {bookmarked ? (
              <BookmarkCheck className="h-3.5 w-3.5" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
            <span>{bookmarked ? "Bookmarked" : "Bookmark"}</span>
          </Button>
          <Button size="sm" variant="secondary" onClick={handleShare}>
            <Share2 className="h-3.5 w-3.5" />
            <span>Share</span>
          </Button>
          <Button size="sm" variant="secondary" onClick={handleCopyLink}>
            <Link2 className="h-3.5 w-3.5" />
            <span>Copy Link</span>
          </Button>
          <CopySocAlertButton
            payload={{
              title: story.editorialHeadline,
              severityLabel: story.isBreaking
                ? `BREAKING · IMP ${story.importanceScore}/100`
                : `IMP ${story.importanceScore}/100`,
              summary: story.shortSummary,
              cves: cves.map((c) => c.entityValue),
              affected: story.whoIsAffected || undefined,
              recommendations: story.defensiveRecommendations,
              primarySourceUrl: story.canonicalSourceUrl,
              pulsePath: `/news/${story.slug}`,
            }}
          />
          <a
            href={story.canonicalSourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-[#2A3948] bg-[#17212A] px-3 text-xs font-medium text-[#F4F7F8] hover:bg-[#1E2C38]"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#36D9E8]" />
            <span>Original Source</span>
          </a>
          <Button
            size="sm"
            variant="cyan"
            onClick={() => setAskOpen((v) => !v)}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Ask AI About Story</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setCorrectionOpen(true)}
          >
            <Flag className="h-3.5 w-3.5" />
            <span>Report Correction</span>
          </Button>
        </div>
      </header>

      {/* Inline Ask AI Contextual Panel */}
      {askOpen && (
        <section
          aria-label="Ask AI about this story"
          className="mt-6 rounded-[3px] border border-[#36D9E8]/40 bg-[#0E1318] p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-xs text-[#36D9E8]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>GROUNDED STORY ANALYST</span>
            </div>
            <span className="font-mono text-[11px] text-[#6E7B8A]">
              Strictly constrained to verified story & source facts
            </span>
          </div>

          <form onSubmit={handleAskAi} className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., Who is affected and what defensive action should a SOC take first?"
              aria-label="Question about this story"
              className="flex-1"
            />
            <Button type="submit" loading={asking} variant="cyan">
              <Send className="h-3.5 w-3.5" />
              <span>Ask</span>
            </Button>
          </form>

          {aiAnswers.length > 0 && (
            <div className="space-y-3 pt-2">
              {aiAnswers.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-4 space-y-2"
                >
                  <p className="font-mono text-xs text-[#B6FF56]">Q: {item.q}</p>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[#F4F7F8]">
                    {item.a}
                  </p>
                  <p className="font-mono text-[10px] text-[#6E7B8A]">
                    Engine: {item.provider}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Dual Reading Mode Switcher */}
      <section className="mt-8 space-y-6">
        <div className="flex flex-col gap-3 rounded-[3px] border border-[#1D2833] bg-[#0E1318] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-[11px] text-[#6E7B8A] uppercase">
              Reading Depth Mode
            </p>
            <p className="text-xs text-[#A6AFBA]">
              Switch between beginner-friendly context and technical practitioner detail.
            </p>
          </div>
          <div
            role="tablist"
            aria-label="Reading depth mode"
            className="inline-flex rounded-[3px] border border-[#243240] bg-[#080B0D] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "simple"}
              onClick={() => setMode("simple")}
              className={`inline-flex items-center gap-1.5 rounded-[2px] px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                mode === "simple"
                  ? "bg-[#B6FF56] text-[#080B0D]"
                  : "text-[#A6AFBA] hover:text-[#F4F7F8]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Simple Explanation</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "technical"}
              onClick={() => setMode("technical")}
              className={`inline-flex items-center gap-1.5 rounded-[2px] px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                mode === "technical"
                  ? "bg-[#36D9E8] text-[#080B0D]"
                  : "text-[#A6AFBA] hover:text-[#F4F7F8]"
              }`}
            >
              <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Technical Breakdown</span>
            </button>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            {/* Selected Reading Mode Panel with smooth morph */}
            <SpotlightCard
              accent={mode === "simple" ? "green" : "cyan"}
              className="p-6 sm:p-7"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={mode}
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                  className="space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider">
                      {mode === "simple" ? (
                        <span className="text-[#B6FF56]">
                          Simple Explanation · Accessible View
                        </span>
                      ) : (
                        <span className="text-[#36D9E8]">
                          Technical Breakdown · Security Practitioners
                        </span>
                      )}
                    </div>
                    <AudioBriefingPlayer
                      title={story.editorialHeadline}
                      text={
                        mode === "simple"
                          ? `${story.shortSummary} ${story.simpleExplanation} ${story.whyItMatters}`
                          : `${story.shortSummary} ${story.technicalBreakdown}`
                      }
                      label={mode === "simple" ? "Listen (Simple)" : "Listen (Tech)"}
                    />
                  </div>
                  {mode === "simple" ? (
                    <GlossaryText
                      text={story.simpleExplanation}
                      className="whitespace-pre-line text-[15px] leading-7 text-[#F4F7F8]"
                    />
                  ) : (
                    <div className="whitespace-pre-line text-[15px] leading-7 text-[#F4F7F8]">
                      {story.technicalBreakdown}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </SpotlightCard>

            {/* Full Context */}
            <section className="space-y-3">
              <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
                Full Situation Report
              </h2>
              <div className="whitespace-pre-line text-[15px] leading-7 text-[#A6AFBA]">
                {story.fullExplanation}
              </div>
            </section>

            {/* Why It Matters & Who Is Affected */}
            <div className="grid gap-4 sm:grid-cols-2">
              {story.whyItMatters && (
                <div className="rounded-[3px] border border-[#1D2833] bg-[#0E1318] p-5 space-y-2">
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B6FF56]">
                    Why It Matters
                  </h3>
                  <p className="text-sm leading-relaxed text-[#A6AFBA]">
                    {story.whyItMatters}
                  </p>
                </div>
              )}
              {story.whoIsAffected && (
                <div className="rounded-[3px] border border-[#1D2833] bg-[#0E1318] p-5 space-y-2">
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#36D9E8]">
                    Who / What Is Affected
                  </h3>
                  <p className="text-sm leading-relaxed text-[#A6AFBA]">
                    {story.whoIsAffected}
                  </p>
                </div>
              )}
            </div>

            {/* Defensive Recommendations */}
            {story.defensiveRecommendations.length > 0 && (
              <section className="rounded-[3px] border border-[#B6FF56]/25 bg-[#111820] p-6 space-y-3">
                <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[#B6FF56] uppercase">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Defensive Recommendations</span>
                </div>
                <ul className="space-y-2 text-sm text-[#F4F7F8] list-disc pl-5">
                  {story.defensiveRecommendations.map((rec, i) => (
                    <li key={i} className="leading-relaxed">
                      {rec}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Fact Separation */}
            {(story.factClassification.confirmedFacts.length > 0 ||
              story.factClassification.reportedClaims.length > 0 ||
              story.factClassification.aiAnalysis.length > 0) && (
              <section className="rounded-[3px] border border-[#1D2833] bg-[#0E1318] p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#F4F7F8]">
                  Evidence & Analytical Separation
                </h2>
                {story.factClassification.confirmedFacts.length > 0 && (
                  <div>
                    <h3 className="font-mono text-[11px] uppercase text-[#B6FF56]">
                      Confirmed Facts
                    </h3>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-[#F4F7F8]">
                      {story.factClassification.confirmedFacts.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {story.factClassification.reportedClaims.length > 0 && (
                  <div>
                    <h3 className="font-mono text-[11px] uppercase text-[#36D9E8]">
                      Reported Claims
                    </h3>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-[#A6AFBA]">
                      {story.factClassification.reportedClaims.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {story.factClassification.aiAnalysis.length > 0 && (
                  <div>
                    <h3 className="font-mono text-[11px] uppercase text-[#A6AFBA]">
                      Editorial / AI Context
                    </h3>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-[#A6AFBA]">
                      {story.factClassification.aiAnalysis.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Right Sidebar: Verifiable Sources, Entities & Tags */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-5 space-y-3">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F7F8]">
                Verifiable Source Attribution
              </h2>
              <ul className="space-y-3">
                {story.sources.map((src) => (
                  <li
                    key={src.id}
                    className="rounded-[2px] border border-[#1D2833] bg-[#0E1318] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#F4F7F8]">
                        {src.sourceName}
                      </span>
                      <Badge tone={src.reliabilityTier === "OFFICIAL" ? "accent" : "cyan"}>
                        {src.reliabilityTier}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#A6AFBA] line-clamp-2">
                      {src.sourceTitle}
                    </p>
                    <a
                      href={src.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-[#B6FF56] hover:underline"
                    >
                      <span>Verify primary source</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {story.entities.length > 0 && (
              <div className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-5 space-y-3">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F7F8]">
                  Extracted Entities
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {story.entities.map((ent) => (
                    <Link
                      key={ent.id}
                      href={
                        ent.entityType === "CVE"
                          ? `/vulnerabilities/${ent.entityValue}`
                          : `/search?q=${encodeURIComponent(ent.entityValue)}`
                      }
                      className="inline-flex items-center gap-1 rounded-[2px] border border-[#243240] bg-[#0E1318] px-2 py-1 font-mono text-[11px] text-[#F4F7F8] hover:border-[#B6FF56]"
                    >
                      <span className="text-[#6E7B8A]">{ent.entityType}:</span>
                      <span>{ent.entityValue}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {story.tags.length > 0 && (
              <div className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-5 space-y-3">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F7F8]">
                  Topics & Tags
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {story.tags.map((tag) => (
                    <Link
                      key={tag.id}
                      href={`/search?q=${encodeURIComponent(tag.name)}`}
                      className="rounded-[2px] border border-[#1D2833] bg-[#0E1318] px-2.5 py-1 text-xs text-[#A6AFBA] hover:border-[#36D9E8] hover:text-[#F4F7F8]"
                    >
                      #{tag.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>

        {/* Related Stories */}
        {story.related.length > 0 && (
          <section className="border-t border-[#1D2833] pt-8 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
              Related Intelligence Reports
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {story.related.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/news/${rel.slug}`}
                  className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-4 transition-colors hover:border-[#2F4356]"
                >
                  <p className="font-display text-base font-semibold text-[#F4F7F8] hover:text-[#B6FF56]">
                    {rel.editorialHeadline}
                  </p>
                  <p className="mt-1.5 text-xs text-[#A6AFBA] line-clamp-2">
                    {rel.shortSummary}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </section>

      {/* Correction Dialog */}
      <Dialog
        open={correctionOpen}
        onClose={() => setCorrectionOpen(false)}
        title="Report a Correction"
        description="Flag a factual error, missing attribution, or CVE discrepancy for verification against primary sources."
      >
        <form onSubmit={handleSubmitCorrection} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="issue-type" className="text-xs font-medium text-[#A6AFBA]">
              Issue Category
            </label>
            <Select
              id="issue-type"
              value={issueType}
              onChange={(e) => setIssueType(e.target.value)}
            >
              <option value="FACTUAL_ERROR">Factual Error</option>
              <option value="CVE_INACCURACY">CVE / Severity Inaccuracy</option>
              <option value="ATTRIBUTION_MISSING">Source Attribution Issue</option>
              <option value="OUTDATED_STATUS">Outdated / Patched Status</option>
              <option value="OTHER">Other Editorial Concern</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="corr-email" className="text-xs font-medium text-[#A6AFBA]">
              Your Email (optional)
            </label>
            <Input
              id="corr-email"
              type="email"
              value={reporterEmail}
              onChange={(e) => setReporterEmail(e.target.value)}
              placeholder="you@domain.com"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="corr-desc" className="text-xs font-medium text-[#A6AFBA]">
              Details & Verifiable Reference
            </label>
            <Textarea
              id="corr-desc"
              required
              minLength={10}
              value={correctionDesc}
              onChange={(e) => setCorrectionDesc(e.target.value)}
              placeholder="Describe the inaccuracy and include a primary vendor/advisory URL if available."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setCorrectionOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submittingCorrection}>
              Submit Correction
            </Button>
          </div>
        </form>
      </Dialog>
      </article>
    </>
  );
}
