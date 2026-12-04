"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Shield } from "lucide-react";

const SESSION_KEY = "reddex_pulse_intro_seen_v1";

/**
 * First-visit session opening choreography (~0.9s).
 * Plays once per browser session so repeat navigation stays instant,
 * skips immediately under prefers-reduced-motion, and dismisses on click/Escape.
 */
export function OpeningIntro() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    if (prefersReduced) return;
    try {
      if (window.sessionStorage.getItem(SESSION_KEY)) return;
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      return;
    }

    const rafId = window.requestAnimationFrame(() => {
      setVisible(true);
    });

    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 980);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setVisible(false);
    };
    window.addEventListener("keydown", onKey);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [prefersReduced]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="presentation"
          onClick={() => setVisible(false)}
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            y: -24,
            transition: { duration: 0.34, ease: [0.23, 1, 0.32, 1] },
          }}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#080B0D] px-6 select-none cursor-pointer cyber-grid-surface"
        >
          {/* Horizontal scanline pulse */}
          <motion.div
            initial={{ scaleX: 0, opacity: 0.2 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
            className="mb-7 h-[2px] w-full max-w-md origin-left bg-gradient-to-r from-[#36D9E8] via-[#B6FF56] to-transparent"
          />

          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.32, delay: 0.08, ease: [0.23, 1, 0.32, 1] }}
            className="flex items-center gap-3.5"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-[3px] border border-[#B6FF56]/70 bg-[#111820] text-[#B6FF56]">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-2xl font-bold tracking-tight text-[#F4F7F8] sm:text-3xl">
                REDDEx <span className="text-[#B6FF56]">Pulse</span>
              </p>
              <p className="font-mono text-[11px] tracking-[0.22em] text-[#36D9E8] uppercase">
                THE PULSE OF THE CYBER WORLD
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25, delay: 0.28 }}
            className="mt-6 flex flex-wrap items-center justify-center gap-3 font-mono text-[10px] tracking-wider text-[#6E7B8A]"
          >
            <span className="text-[#B6FF56]">● 14 VERIFIED FEEDS</span>
            <span>·</span>
            <span>CISA KEV + NVD</span>
            <span>·</span>
            <span>MITRE ATT&CK</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
