"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Layers, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { ScrambleText } from "@/components/ui/scramble-text";
import { StoryCoverArt } from "@/components/news/story-cover-art";
import { cn, formatRelativeDate } from "@/lib/utils";
import type { PublicStoryListItem } from "@/lib/data/public-queries";

export interface StoryCardProps {
  story: PublicStoryListItem;
  featured?: boolean;
  index?: number;
  showCover?: boolean;
  showWhyItMatters?: boolean;
}

function getUrgencyBadge(score: number): {
  label: string;
  tone: "critical" | "warning" | "cyan" | "muted";
  hint: string;
} {
  if (score >= 85) {
    return {
      label: `CRITICAL · ${score}`,
      tone: "critical",
      hint: "Importance score 85–100: Urgent active threat, widespread exploitation, or major breach.",
    };
  }
  if (score >= 72) {
    return {
      label: `HIGH IMPACT · ${score}`,
      tone: "warning",
      hint: "Importance score 72–84: Significant security advisory or enterprise risk.",
    };
  }
  return {
    label: `BRIEFING · ${score}`,
    tone: "muted",
    hint: "Importance score under 72: Notable industry update, research, or defense guidance.",
  };
}

export function StoryCard({
  story,
  featured = false,
  index = 0,
  showCover = true,
  showWhyItMatters = false,
}: StoryCardProps) {
  const prefersReduced = useReducedMotion();
  const urgency = getUrgencyBadge(story.importanceScore);
  const spotlightAccent = story.isBreaking
    ? "critical"
    : story.category?.slug === "nation-state-apt" ||
      story.category?.slug === "cloud-identity"
    ? "cyan"
    : "green";

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        prefersReduced
          ? undefined
          : {
              duration: 0.28,
              delay: Math.min(index * 0.045, 0.22),
              ease: [0.23, 1, 0.32, 1],
            }
      }
      className="h-full"
    >
      <SpotlightCard
        accent={spotlightAccent}
        className="group flex h-full flex-col overflow-hidden transition-colors duration-150 hover:bg-[#141D26]"
      >
        {showCover && (
          <Link href={`/news/${story.slug}`} tabIndex={-1} className="block">
            <StoryCoverArt
              slug={story.slug}
              categorySlug={story.category?.slug}
              categoryName={story.category?.name}
              importanceScore={story.importanceScore}
              isBreaking={story.isBreaking}
              cves={story.cves}
              variant={featured ? "featured" : "card"}
            />
          </Link>
        )}

        <article
          className={cn(
            "relative z-10 flex flex-1 flex-col justify-between",
            featured ? "p-6 sm:p-7" : "p-5"
          )}
        >
          <div>
            {/* Metadata Row with Plain-English Urgency */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {story.isBreaking && <Badge tone="critical">BREAKING</Badge>}
                {story.category && (
                  <Link
                    href={`/category/${story.category.slug}`}
                    className="inline-flex items-center rounded-[2px] border border-[#243240] bg-[#0E1318] px-2 py-0.5 font-mono text-[11px] text-[#36D9E8] hover:border-[#36D9E8]/50"
                  >
                    {story.category.name}
                  </Link>
                )}
              </div>
              <span title={urgency.hint}>
                <Badge tone={urgency.tone}>
                  <ScrambleText text={urgency.label} />
                </Badge>
              </span>
            </div>

            {/* Headline */}
            <h3
              className={cn(
                "mt-3.5 font-display font-bold leading-snug text-[#F4F7F8] transition-colors duration-150 group-hover:text-[#B6FF56]",
                featured ? "text-2xl sm:text-3xl" : "text-lg"
              )}
            >
              <Link href={`/news/${story.slug}`} className="focus:outline-none">
                {story.editorialHeadline}
              </Link>
            </h3>

            {/* Short Summary */}
            <p
              className={cn(
                "mt-2.5 leading-relaxed text-[#A6AFBA]",
                featured ? "text-base max-w-2xl" : "text-sm line-clamp-3"
              )}
            >
              {story.shortSummary}
            </p>

            {/* Plain-English "Why It Matters" Takeaway */}
            {(featured || showWhyItMatters) && story.whyItMatters && (
              <div className="mt-3.5 rounded-[2px] border-l-2 border-[#B6FF56]/70 bg-[#0E1318]/90 px-3 py-2 text-xs leading-relaxed text-[#A6AFBA]">
                <span className="font-mono text-[10px] font-semibold uppercase text-[#B6FF56]">
                  Why it matters:{" "}
                </span>
                <span className="line-clamp-2">{story.whyItMatters}</span>
              </div>
            )}

            {/* CVE Tags if present */}
            {story.cves.length > 0 && (
              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {story.cves.slice(0, 3).map((cve) => (
                  <Link key={cve} href={`/vulnerabilities/${cve}`}>
                    <Badge tone="critical" className="hover:bg-[#FF555D]/25">
                      <ScrambleText text={cve} />
                    </Badge>
                  </Link>
                ))}
                {story.cves.length > 3 && (
                  <Badge tone="muted">+{story.cves.length - 3} CVE</Badge>
                )}
              </div>
            )}
          </div>

          {/* Footer Attribution */}
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#1D2833] pt-3.5 text-xs text-[#6E7B8A]">
            <div className="flex flex-wrap items-center gap-3">
              <span
                suppressHydrationWarning
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[#A6AFBA]"
              >
                <Clock className="h-3 w-3 text-[#6E7B8A]" aria-hidden="true" />
                {formatRelativeDate(story.publishedAt)}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                <Layers className="h-3 w-3 text-[#36D9E8]" aria-hidden="true" />
                {story.sourceCount} {story.sourceCount === 1 ? "source" : "sources"}
              </span>
            </div>

            <Link
              href={`/news/${story.slug}`}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[#B6FF56] hover:underline"
            >
              <span>Simple + Tech</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </article>
      </SpotlightCard>
    </motion.div>
  );
}
