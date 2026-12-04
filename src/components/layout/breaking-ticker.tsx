import Link from "next/link";
import { Radio, Activity } from "lucide-react";
import { formatRelativeDate } from "@/lib/utils";

export interface TickerItem {
  slug: string;
  headline: string;
  categoryName?: string | null;
  isBreaking?: boolean;
}

export interface WireHealthInfo {
  activeSources: number;
  healthySources: number;
  lastSyncedAt: Date | string | null;
}

export function BreakingTicker({
  items,
  wireHealth,
}: {
  items: TickerItem[];
  wireHealth?: WireHealthInfo;
}) {
  const freshnessPill = wireHealth ? (
    <div className="z-10 hidden shrink-0 items-center gap-2 border-l border-[#1D2833] bg-[#0E1318] px-4 py-2.5 font-mono text-[10px] text-[#A6AFBA] md:flex">
      <Activity className="h-3 w-3 text-[#B6FF56]" aria-hidden="true" />
      <span>
        WIRE SYNCED{" "}
        <strong className="text-[#F4F7F8]">
          {wireHealth.lastSyncedAt
            ? formatRelativeDate(wireHealth.lastSyncedAt).toUpperCase()
            : "PENDING"}
        </strong>
      </span>
      <span className="text-[#2A3948]">·</span>
      <span className="text-[#B6FF56]">
        {wireHealth.healthySources}/{wireHealth.activeSources} FEEDS
      </span>
    </div>
  ) : null;

  if (items.length === 0) {
    return (
      <div className="border-y border-[#1D2833] bg-[#0E1318]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3 px-4 py-2.5 sm:px-6">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-[2px] border border-[#36D9E8]/40 bg-[#36D9E8]/10 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#36D9E8] uppercase">
              <Radio className="h-3 w-3" aria-hidden="true" />
              WIRE STANDBY
            </span>
            <p className="truncate font-mono text-xs text-[#A6AFBA]">
              Autonomous intelligence wire active. Verified alerts stream here continuously.
            </p>
          </div>
          {freshnessPill}
        </div>
      </div>
    );
  }

  const duplicated = items.length >= 2 ? [...items, ...items] : items;

  return (
    <div
      className="border-y border-[#1D2833] bg-[#0E1318] overflow-hidden"
      aria-label="Breaking cybersecurity news ticker"
    >
      <div className="mx-auto flex max-w-7xl items-center">
        <div className="z-10 flex shrink-0 items-center gap-2 border-r border-[#1D2833] bg-[#0E1318] px-4 py-2.5 sm:px-6">
          <span className="h-2 w-2 rounded-full bg-[#FF555D]" aria-hidden="true" />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-[#FF555D] uppercase">
            Breaking Wire
          </span>
        </div>
        <div className="relative flex-1 overflow-hidden py-2.5">
          <div className={items.length >= 2 ? "animate-ticker gap-8 px-4" : "flex gap-8 px-4"}>
            {duplicated.map((item, idx) => (
              <Link
                key={`${item.slug}-${idx}`}
                href={`/news/${item.slug}`}
                className="inline-flex shrink-0 items-center gap-2.5 text-xs text-[#F4F7F8] transition-colors hover:text-[#B6FF56]"
              >
                {item.categoryName && (
                  <span className="font-mono text-[10px] text-[#36D9E8] uppercase">
                    [{item.categoryName}]
                  </span>
                )}
                <span className="font-medium">{item.headline}</span>
                <span className="text-[#2A3948]" aria-hidden="true">
                  {"///"}
                </span>
              </Link>
            ))}
          </div>
        </div>
        {freshnessPill}
      </div>
    </div>
  );
}
