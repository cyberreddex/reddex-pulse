"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  accent?: "green" | "cyan" | "critical";
}

const ACCENT_VARS = {
  green: {
    "--spotlight-color": "rgba(182, 255, 86, 0.58)",
    "--spotlight-fill": "rgba(182, 255, 86, 0.05)",
  },
  cyan: {
    "--spotlight-color": "rgba(54, 217, 232, 0.58)",
    "--spotlight-fill": "rgba(54, 217, 232, 0.05)",
  },
  critical: {
    "--spotlight-color": "rgba(255, 85, 93, 0.62)",
    "--spotlight-fill": "rgba(255, 85, 93, 0.06)",
  },
} as const;

export function SpotlightCard({
  accent = "green",
  className,
  style,
  onMouseMove,
  children,
  ...props
}: SpotlightCardProps) {
  const ref = React.useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      el.style.setProperty("--my", `${e.clientY - rect.top}px`);
    }
    onMouseMove?.(e);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      style={{
        ...(ACCENT_VARS[accent] as React.CSSProperties),
        ...style,
      }}
      className={cn(
        "spotlight-surface rounded-[3px] border border-[#1D2833] bg-[#111820]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
