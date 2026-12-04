"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, ShieldAlert, Radio, ShieldCheck } from "lucide-react";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { Badge } from "@/components/ui/badge";
import type { CyberPostureSnapshot } from "@/lib/data/public-queries";

const LEVEL_STYLES = {
  GUARDED: {
    accent: "green" as const,
    text: "text-[#B6FF56]",
    badgeTone: "accent" as const,
    bars: 1,
    barColor: "#B6FF56",
  },
  ELEVATED: {
    accent: "cyan" as const,
    text: "text-[#F5B942]",
    badgeTone: "warning" as const,
    bars: 2,
    barColor: "#F5B942",
  },
  HIGH: {
    accent: "critical" as const,
    text: "text-[#FF555D]",
    badgeTone: "critical" as const,
    bars: 3,
    barColor: "#FF555D",
  },
};

export function CyberPostureGauge({
  posture,
}: {
  posture: CyberPostureSnapshot;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const style = LEVEL_STYLES[posture.level];

  return (
    <SpotlightCard accent={style.accent} className="p-5 sm:p-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Level & Visual Segmented Gauge */}
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#A6AFBA]">
              Real-Data Cyber Posture
            </span>
            <Badge tone={style.badgeTone}>{posture.level}</Badge>
            <div className="flex items-center gap-1" aria-hidden="true">
              {[1, 2, 3].map((step) => (
                <span
                  key={step}
                  className="h-2 w-6 rounded-[1px]"
                  style={{
                    backgroundColor:
                      step <= style.bars ? style.barColor : "#1D2833",
                  }}
                />
              ))}
            </div>
          </div>

          <p className="text-sm leading-relaxed text-[#F4F7F8]">
            {posture.summary}
          </p>
        </div>

        {/* Right: Transparent Signal Counts + Toggle */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-4 rounded-[2px] border border-[#1D2833] bg-[#0E1318] px-4 py-2 font-mono text-xs">
            <div title="CISA KEV additions in last 14 days">
              <span className="text-[#6E7B8A]">14d KEV: </span>
              <strong className="text-[#FF555D]">{posture.recentKevCount}</strong>
            </div>
            <span className="text-[#243240]">|</span>
            <div title="Synced Critical CVEs (CVSS >= 9.0)">
              <span className="text-[#6E7B8A]">Critical CVEs: </span>
              <strong className="text-[#F5B942]">{posture.criticalCveCount}</strong>
            </div>
            <span className="text-[#243240]">|</span>
            <div title="Breaking advisories in last 7 days">
              <span className="text-[#6E7B8A]">7d Breaking: </span>
              <strong className="text-[#36D9E8]">
                {posture.breakingStoriesCount}
              </strong>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="inline-flex h-9 items-center gap-1.5 rounded-[3px] border border-[#2A3948] bg-[#0E1318] px-3 font-mono text-xs text-[#F4F7F8] hover:border-[#B6FF56] cursor-pointer"
          >
            <span>{expanded ? "Hide Evidence" : "Why This Rating?"}</span>
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Transparent Evidence Drawer */}
      {expanded && (
        <div className="mt-5 grid gap-5 border-t border-[#1D2833] pt-5 md:grid-cols-2">
          <div className="space-y-2.5">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-[#FF555D]">
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Recent Actively Exploited CVEs (CISA KEV)</span>
            </p>
            {posture.drivingKevs.length === 0 ? (
              <p className="text-xs text-[#A6AFBA]">
                No new CISA KEV additions in the last 14 days.
              </p>
            ) : (
              <ul className="space-y-2">
                {posture.drivingKevs.map((k) => (
                  <li
                    key={k.cveId}
                    className="rounded-[2px] border border-[#1D2833] bg-[#0E1318] px-3 py-2 text-xs"
                  >
                    <Link
                      href={`/vulnerabilities/${k.cveId}`}
                      className="font-mono font-semibold text-[#FF555D] hover:underline"
                    >
                      {k.cveId}
                    </Link>
                    {k.kevDateAdded && (
                      <span className="ml-2 font-mono text-[10px] text-[#6E7B8A]">
                        added {k.kevDateAdded}
                      </span>
                    )}
                    <p className="mt-0.5 text-[#A6AFBA] line-clamp-1">{k.title}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-2.5">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-[#36D9E8]">
              <Radio className="h-3.5 w-3.5" />
              <span>Active Breaking Advisories (Last 7 Days)</span>
            </p>
            {posture.drivingBreaking.length === 0 ? (
              <p className="inline-flex items-center gap-1.5 text-xs text-[#A6AFBA]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#B6FF56]" />
                <span>No critical breaking advisories in the past 7 days.</span>
              </p>
            ) : (
              <ul className="space-y-2">
                {posture.drivingBreaking.map((b) => (
                  <li
                    key={b.slug}
                    className="rounded-[2px] border border-[#1D2833] bg-[#0E1318] px-3 py-2 text-xs"
                  >
                    <Link
                      href={`/news/${b.slug}`}
                      className="font-medium text-[#F4F7F8] hover:text-[#B6FF56]"
                    >
                      {b.editorialHeadline}
                    </Link>
                    <span className="ml-2 font-mono text-[10px] text-[#B6FF56]">
                      IMP {b.importanceScore}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </SpotlightCard>
  );
}
