"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import {
  ChevronUp,
  ChevronDown,
  ExternalLink,
  Link2,
  BookOpen,
  Terminal,
  ArrowUpRight,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StoryCoverArt } from "@/components/news/story-cover-art";
import { GlossaryText } from "@/components/news/glossary-text";
import { ScrambleText } from "@/components/ui/scramble-text";
import { useToast } from "@/components/ui/toast";
import { formatRelativeDate } from "@/lib/utils";

export interface PulseDeckStory {
  id: string;
  slug: string;
  editorialHeadline: string;
  shortSummary: string;
  simpleExplanation: string;
  technicalBreakdown: string;
  whyItMatters: string;
  importanceScore: number;
  isBreaking: boolean;
  canonicalSourceUrl: string;
  authorAttribution: string | null;
  publishedAt: string | null;
  category: { name: string; slug: string } | null;
  cves: string[];
}

export function RapidPulseDeck({ stories }: { stories: PulseDeckStory[] }) {
  const { pushToast } = useToast();
  const prefersReduced = useReducedMotion();
  const [index, setIndex] = React.useState(0);
  const [direction, setDirection] = React.useState(1);
  const [mode, setMode] = React.useState<"simple" | "technical">("simple");

  const total = stories.length;
  const current = stories[index];

  const go = React.useCallback(
    (delta: number) => {
      if (total <= 1) return;
      setDirection(delta > 0 ? 1 : -1);
      setIndex((prev) => (prev + delta + total) % total);
    },
    [total]
  );

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === "ArrowDown" || e.key.toLowerCase() === "j") {
        e.preventDefault();
        go(1);
      } else if (e.key === "ArrowUp" || e.key.toLowerCase() === "k") {
        e.preventDefault();
        go(-1);
      } else if (e.key.toLowerCase() === "t") {
        setMode((m) => (m === "simple" ? "technical" : "simple"));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y < -55 || info.velocity.y < -350) {
      go(1);
    } else if (info.offset.y > 55 || info.velocity.y > 350) {
      go(-1);
    }
  };

  if (!current) return null;

  const copyStoryLink = async () => {
    const url = `${window.location.origin}/news/${current.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      pushToast({ title: "Story link copied", variant: "success" });
    } catch {
      pushToast({ title: "Link ready", description: url, variant: "info" });
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Top Telemetry Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[3px] border border-[#1D2833] bg-[#0E1318] px-4 py-2.5">
        <div className="flex items-center gap-2.5 font-mono text-xs">
          <Zap className="h-3.5 w-3.5 text-[#B6FF56]" aria-hidden="true" />
          <span className="text-[#F4F7F8] font-semibold">
            CARD {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
          <span className="hidden sm:inline text-[#6E7B8A]">
            · ↑/↓ or J/K to navigate · T to flip depth
          </span>
        </div>

        {/* Animated Mode Pill */}
        <div
          role="tablist"
          aria-label="Deck reading depth"
          className="relative inline-flex rounded-[3px] border border-[#243240] bg-[#080B0D] p-0.5"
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
                className={`relative z-10 inline-flex items-center gap-1.5 px-3 py-1 font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                  active ? "text-[#080B0D]" : "text-[#A6AFBA] hover:text-[#F4F7F8]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="pulse-mode-pill"
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { type: "spring", duration: 0.3, bounce: 0.12 }
                    }
                    className={`absolute inset-0 -z-10 rounded-[2px] ${
                      m === "simple" ? "bg-[#B6FF56]" : "bg-[#36D9E8]"
                    }`}
                  />
                )}
                {m === "simple" ? (
                  <BookOpen className="h-3 w-3" />
                ) : (
                  <Terminal className="h-3 w-3" />
                )}
                <span>{m === "simple" ? "Simple" : "Technical"}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Progress Dots */}
      <div className="flex gap-1" aria-hidden="true">
        {stories.map((st, i) => (
          <button
            key={st.id}
            type="button"
            onClick={() => {
              setDirection(i > index ? 1 : -1);
              setIndex(i);
            }}
            className={`h-1 flex-1 transition-colors cursor-pointer ${
              i === index
                ? "bg-[#B6FF56]"
                : i < index
                ? "bg-[#36D9E8]/50"
                : "bg-[#1D2833]"
            }`}
          />
        ))}
      </div>

      {/* Swipeable Editorial Card Stack */}
      <div className="relative min-h-[540px]">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.article
            key={current.id}
            custom={direction}
            drag={prefersReduced ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.22}
            onDragEnd={handleDragEnd}
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: direction > 0 ? 36 : -36, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: direction > 0 ? -36 : 36, scale: 0.97 }
            }
            transition={
              prefersReduced
                ? { duration: 0.12 }
                : { type: "spring", duration: 0.42, bounce: 0.14 }
            }
            className="overflow-hidden rounded-[3px] border border-[#243240] bg-[#111820] shadow-2xl touch-pan-x"
          >
            <StoryCoverArt
              slug={current.slug}
              categorySlug={current.category?.slug}
              categoryName={current.category?.name}
              importanceScore={current.importanceScore}
              isBreaking={current.isBreaking}
              cves={current.cves}
              variant="deck"
            />

            <div className="p-6 sm:p-8 space-y-5">
              {/* Badges */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {current.isBreaking && <Badge tone="critical">BREAKING</Badge>}
                  {current.category && (
                    <Badge tone="cyan">{current.category.name}</Badge>
                  )}
                  {current.cves.slice(0, 3).map((cve) => (
                    <Link key={cve} href={`/vulnerabilities/${cve}`}>
                      <Badge tone="critical" className="hover:bg-[#FF555D]/25">
                        <ScrambleText text={cve} />
                      </Badge>
                    </Link>
                  ))}
                </div>
                <span
                  suppressHydrationWarning
                  className="font-mono text-xs text-[#6E7B8A]"
                >
                  {formatRelativeDate(current.publishedAt)}
                </span>
              </div>

              {/* Headline */}
              <h2 className="font-display text-2xl font-bold leading-snug text-[#F4F7F8] sm:text-3xl">
                {current.editorialHeadline}
              </h2>

              {/* Dual-Mode Concise Body */}
              <div className="rounded-[3px] border border-[#1D2833] bg-[#0E1318] p-4 sm:p-5 space-y-2">
                <p
                  className={`font-mono text-[10px] uppercase tracking-wider ${
                    mode === "simple" ? "text-[#B6FF56]" : "text-[#36D9E8]"
                  }`}
                >
                  {mode === "simple"
                    ? "Simple 60-Second Brief"
                    : "Technical Practitioner Breakdown"}
                </p>
                {mode === "simple" ? (
                  <GlossaryText
                    text={current.simpleExplanation}
                    className="text-sm leading-relaxed text-[#F4F7F8] sm:text-[15px]"
                  />
                ) : (
                  <p className="text-sm leading-relaxed text-[#F4F7F8] sm:text-[15px]">
                    {current.technicalBreakdown}
                  </p>
                )}
              </div>

              {current.whyItMatters && (
                <p className="text-xs leading-relaxed text-[#A6AFBA]">
                  <span className="font-mono uppercase text-[#B6FF56]">
                    Why it matters:{" "}
                  </span>
                  {current.whyItMatters}
                </p>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1D2833] pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/news/${current.slug}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[3px] bg-[#B6FF56] px-4 text-xs font-semibold text-[#080B0D] hover:bg-[#C8FF7D]"
                  >
                    <span>Full Report & Ask AI</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  <a
                    href={current.canonicalSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-[3px] border border-[#2A3948] bg-[#0E1318] px-3 text-xs font-medium text-[#F4F7F8] hover:bg-[#17212A]"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-[#36D9E8]" />
                    <span>Primary Source</span>
                  </a>
                  <Button size="sm" variant="ghost" onClick={copyStoryLink}>
                    <Link2 className="h-3.5 w-3.5" />
                    <span>Copy Link</span>
                  </Button>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => go(-1)}
                    aria-label="Previous briefing card"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => go(1)}
                    aria-label="Next briefing card"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </motion.article>
        </AnimatePresence>
      </div>
    </div>
  );
}
