"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Radio, Sparkles } from "lucide-react";
import { StoryCard } from "@/components/news/story-card";
import type { PublicStoryListItem } from "@/lib/data/public-queries";

export function HomepageFeedExplorer({
  stories,
  defaultStories,
}: {
  stories: PublicStoryListItem[];
  defaultStories?: PublicStoryListItem[];
}) {
  const prefersReduced = useReducedMotion();
  const [selectedSlug, setSelectedSlug] = React.useState<string>("all");
  const [showImpact, setShowImpact] = React.useState(true);

  const availableCategories = React.useMemo(() => {
    const map = new Map<string, { slug: string; name: string; count: number }>();
    for (const s of stories) {
      if (!s.category) continue;
      const existing = map.get(s.category.slug);
      if (existing) existing.count++;
      else
        map.set(s.category.slug, {
          slug: s.category.slug,
          name: s.category.name,
          count: 1,
        });
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [stories]);

  const visibleStories = React.useMemo(() => {
    const pool =
      selectedSlug === "all"
        ? (defaultStories ?? stories)
        : stories.filter((s) => s.category?.slug === selectedSlug);
    return pool.slice(0, 6);
  }, [stories, defaultStories, selectedSlug]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#1D2833] pb-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#36D9E8]">
            Verified Wire
          </p>
          <h2
            id="latest-heading"
            className="mt-1 font-display text-2xl font-bold text-[#F4F7F8]"
          >
            Latest Cyber News
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowImpact((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors cursor-pointer ${
              showImpact
                ? "border-[#B6FF56]/50 bg-[#B6FF56]/12 text-[#B6FF56]"
                : "border-[#243240] bg-[#0E1318] text-[#A6AFBA]"
            }`}
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>{showImpact ? "Why It Matters: ON" : "Why It Matters: OFF"}</span>
          </button>

          <Link
            href="/breaking"
            className="inline-flex items-center gap-1 font-mono text-xs text-[#FF555D] hover:underline"
          >
            <Radio className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Breaking desk</span>
          </Link>
        </div>
      </div>

      {/* Live Instant Desk Filter Pills */}
      {availableCategories.length > 1 && (
        <div
          role="tablist"
          aria-label="Filter latest news by topic"
          className="flex flex-wrap items-center gap-1.5"
        >
          {[
            { slug: "all", name: "All Topics", count: stories.length },
            ...availableCategories,
          ].map((cat) => {
            const active = selectedSlug === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedSlug(cat.slug)}
                className={`relative rounded-[2px] border px-3 py-1 font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-[#B6FF56] text-[#080B0D]"
                    : "border-[#1D2833] bg-[#0E1318] text-[#A6AFBA] hover:border-[#2A3948] hover:text-[#F4F7F8]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="home-desk-filter"
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { type: "spring", duration: 0.3, bounce: 0.1 }
                    }
                    className="absolute inset-0 -z-10 rounded-[2px] bg-[#B6FF56]"
                  />
                )}
                <span className="relative z-10">
                  {cat.name}{" "}
                  <span className={active ? "opacity-75" : "text-[#6E7B8A]"}>
                    ({cat.count})
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {visibleStories.length === 0 ? (
        <p className="rounded-[3px] border border-[#1D2833] bg-[#0E1318] p-5 text-sm text-[#A6AFBA]">
          No published stories in this topic yet. Switch back to{" "}
          <button
            type="button"
            onClick={() => setSelectedSlug("all")}
            className="text-[#B6FF56] underline cursor-pointer"
          >
            All Topics
          </button>
          .
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {visibleStories.map((story, idx) => (
            <StoryCard
              key={story.id}
              story={story}
              index={idx}
              showWhyItMatters={showImpact}
            />
          ))}
        </div>
      )}
    </div>
  );
}
