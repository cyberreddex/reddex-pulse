import * as React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  icon?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  secondaryLabel,
  secondaryHref,
  icon,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "rounded-[3px] border border-dashed border-[#2A3948] bg-[#0E1318]/90 px-6 py-10 text-left sm:px-8",
        className
      )}
    >
      <div className="flex items-start gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[3px] border border-[#243240] bg-[#111820] text-[#36D9E8]">
          {icon ?? <ShieldAlert className="h-5 w-5" aria-hidden="true" />}
        </div>
        <div className="max-w-xl space-y-2">
          <h3 className="font-display text-lg font-semibold text-[#F4F7F8]">
            {title}
          </h3>
          <p className="text-sm leading-relaxed text-[#A6AFBA]">{description}</p>
          {(actionLabel || secondaryLabel) && (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {actionLabel && actionHref && (
                <Link
                  href={actionHref}
                  className="inline-flex h-9 items-center rounded-[3px] bg-[#B6FF56] px-4 text-xs font-semibold text-[#080B0D] transition-colors hover:bg-[#C8FF7D]"
                >
                  {actionLabel}
                </Link>
              )}
              {secondaryLabel && secondaryHref && (
                <Link
                  href={secondaryHref}
                  className="inline-flex h-9 items-center rounded-[3px] border border-[#2A3948] bg-[#111820] px-4 text-xs font-medium text-[#F4F7F8] transition-colors hover:bg-[#17212A]"
                >
                  {secondaryLabel}
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
