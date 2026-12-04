import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeTone =
  | "default"
  | "accent"
  | "cyan"
  | "critical"
  | "warning"
  | "muted";

const toneStyles: Record<BadgeTone, string> = {
  default: "bg-[#17212A] text-[#F4F7F8] border-[#2A3948]",
  accent: "bg-[#B6FF56]/12 text-[#B6FF56] border-[#B6FF56]/35",
  cyan: "bg-[#36D9E8]/12 text-[#36D9E8] border-[#36D9E8]/35",
  critical: "bg-[#FF555D]/14 text-[#FF555D] border-[#FF555D]/40",
  warning: "bg-[#F5B942]/14 text-[#F5B942] border-[#F5B942]/40",
  muted: "bg-[#0E1318] text-[#A6AFBA] border-[#1D2833]",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ tone = "default", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-medium leading-4 tracking-wide",
        toneStyles[tone],
        className
      )}
      {...props}
    />
  );
}

export function severityToTone(severity: string): BadgeTone {
  switch (severity.toUpperCase()) {
    case "CRITICAL":
      return "critical";
    case "HIGH":
      return "warning";
    case "MEDIUM":
      return "cyan";
    case "LOW":
      return "accent";
    default:
      return "muted";
  }
}

export function statusToTone(status: string): BadgeTone {
  switch (status.toUpperCase()) {
    case "PUBLISHED":
    case "APPROVED":
      return "accent";
    case "PENDING_REVIEW":
    case "AI_READY":
    case "SCHEDULED":
      return "cyan";
    case "NEEDS_REVISION":
    case "PROCESSING":
      return "warning";
    case "REJECTED":
      return "critical";
    default:
      return "muted";
  }
}
