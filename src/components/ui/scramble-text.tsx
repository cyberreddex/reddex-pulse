"use client";

import * as React from "react";
import { useReducedMotion } from "framer-motion";

const GLYPHS = "0123456789ABCDEF/#_";

export function ScrambleText({
  text,
  className,
  durationMs = 260,
}: {
  text: string;
  className?: string;
  durationMs?: number;
}) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = React.useState(text);

  React.useEffect(() => {
    if (prefersReduced) return;

    let rafId = 0;
    const start = performance.now();

    const frame = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const lockedCount = Math.floor(progress * text.length);

      let out = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i]!;
        if (ch === " " || ch === "-" || ch === ":" || i < lockedCount) {
          out += ch;
        } else {
          out += GLYPHS[(i + Math.floor(now / 35)) % GLYPHS.length];
        }
      }
      setDisplay(out);

      if (progress < 1) {
        rafId = requestAnimationFrame(frame);
      } else {
        setDisplay(text);
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [text, durationMs, prefersReduced]);

  return <span className={className}>{prefersReduced ? text : display}</span>;
}
