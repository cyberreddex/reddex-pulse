"use client";

import Link from "next/link";
import { ShieldAlert, Flame } from "lucide-react";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { AnimatedCounter } from "@/components/ui/animated-counter";

export interface SeverityBreakdown {
  CRITICAL: number;
  HIGH: number;
  MEDIUM: number;
  LOW: number;
  UNKNOWN: number;
  KEV: number;
  TOTAL: number;
}

const SEGMENTS: Array<{
  key: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN";
  label: string;
  color: string;
  text: string;
}> = [
  { key: "CRITICAL", label: "Critical", color: "#FF555D", text: "text-[#FF555D]" },
  { key: "HIGH", label: "High", color: "#F5B942", text: "text-[#F5B942]" },
  { key: "MEDIUM", label: "Medium", color: "#36D9E8", text: "text-[#36D9E8]" },
  { key: "LOW", label: "Low", color: "#B6FF56", text: "text-[#B6FF56]" },
  { key: "UNKNOWN", label: "Unscored", color: "#4A5A6B", text: "text-[#A6AFBA]" },
];

export function VulnSeverityRadar({
  breakdown,
  activeSeverity,
  kevOnly,
}: {
  breakdown: SeverityBreakdown;
  activeSeverity?: string;
  kevOnly: boolean;
}) {
  if (breakdown.TOTAL === 0) return null;

  return (
    <SpotlightCard accent="critical" className="p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-mono text-xs text-[#F4F7F8]">
          <ShieldAlert className="h-4 w-4 text-[#FF555D]" aria-hidden="true" />
          <span>LIVE SEVERITY DISTRIBUTION</span>
          <span className="text-[#6E7B8A]">· {breakdown.TOTAL} SYNCED CVES</span>
        </div>

        <Link
          href={kevOnly ? "/vulnerabilities" : "/vulnerabilities?kevOnly=true"}
          className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
            kevOnly
              ? "border-[#FF555D] bg-[#FF555D]/20 text-[#FF555D]"
              : "border-[#FF555D]/40 bg-[#0E1318] text-[#FF555D] hover:bg-[#FF555D]/15"
          }`}
        >
          <Flame className="h-3.5 w-3.5" aria-hidden="true" />
          <span>CISA KEV Active: {breakdown.KEV}</span>
        </Link>
      </div>

      {/* Stacked proportional telemetry bar */}
      <div
        className="flex h-3 w-full overflow-hidden rounded-[2px] bg-[#0E1318] border border-[#1D2833]"
        role="img"
        aria-label={`Severity breakdown: ${breakdown.CRITICAL} Critical, ${breakdown.HIGH} High, ${breakdown.MEDIUM} Medium, ${breakdown.LOW} Low`}
      >
        {SEGMENTS.map((seg) => {
          const val = breakdown[seg.key];
          if (val <= 0) return null;
          const pct = (val / breakdown.TOTAL) * 100;
          return (
            <div
              key={seg.key}
              style={{ width: `${pct}%`, backgroundColor: seg.color }}
              title={`${seg.label}: ${val}`}
              className="h-full border-r border-[#080B0D]/60 last:border-r-0"
            />
          );
        })}
      </div>

      {/* Interactive Filter Pills */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {SEGMENTS.map((seg) => {
          const val = breakdown[seg.key];
          const isActive = activeSeverity?.toUpperCase() === seg.key;
          return (
            <Link
              key={seg.key}
              href={
                isActive
                  ? "/vulnerabilities"
                  : `/vulnerabilities?severity=${seg.key}${kevOnly ? "&kevOnly=true" : ""}`
              }
              className={`rounded-[2px] border px-3 py-2.5 transition-colors ${
                isActive
                  ? "border-[#B6FF56] bg-[#17212A]"
                  : "border-[#1D2833] bg-[#0E1318] hover:border-[#2A3948]"
              }`}
            >
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#A6AFBA]">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                <span>{seg.label}</span>
              </div>
              <p className={`mt-1 font-display text-xl font-bold ${seg.text}`}>
                <AnimatedCounter value={val} />
              </p>
            </Link>
          );
        })}
      </div>
    </SpotlightCard>
  );
}
