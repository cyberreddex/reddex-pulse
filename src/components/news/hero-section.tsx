"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Radar, ShieldCheck, Zap } from "lucide-react";
import { TelemetryGlobe } from "@/components/ui/telemetry-globe";
import { PulseWaveform } from "@/components/ui/pulse-waveform";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { ScrambleText } from "@/components/ui/scramble-text";

export interface HeroStats {
  publishedStories: number;
  activeSources: number;
  trackedVulnerabilities: number;
  knownExploitedCount: number;
}

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

export function HeroSection({ stats }: { stats: HeroStats }) {
  const prefersReduced = useReducedMotion();

  return (
    <section className="relative overflow-hidden border-b border-[#1D2833] bg-[#080B0D] cyber-grid-surface">
      {/* Subtle ambient glow behind globe */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-[460px] w-[520px] rounded-full bg-[#36D9E8]/[0.05] blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          {/* Left Orchestrated Editorial Statement */}
          <div className="space-y-6 lg:col-span-7">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
              className="inline-flex items-center gap-2 rounded-[2px] border border-[#243240] bg-[#0E1318]/90 px-3 py-1 font-mono text-xs text-[#36D9E8]"
            >
              <ShieldCheck
                className="h-3.5 w-3.5 text-[#B6FF56]"
                aria-hidden="true"
              />
              <ScrambleText text="REDDEx PULSE · VERIFIED CYBER INTELLIGENCE" />
            </motion.div>

            {/* Masked Line-by-Line Display Headline Reveal */}
            <h1 className="font-display text-4xl font-bold tracking-tight text-[#F4F7F8] sm:text-6xl lg:text-[62px] lg:leading-[1.03]">
              <span className="block overflow-hidden">
                <motion.span
                  className="block"
                  initial={prefersReduced ? false : { y: "100%", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.38, delay: 0.06, ease: EASE_OUT }}
                >
                  THE CYBER WORLD
                </motion.span>
              </span>
              <span className="block overflow-hidden">
                <motion.span
                  className="block text-[#B6FF56]"
                  initial={prefersReduced ? false : { y: "100%", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.38, delay: 0.14, ease: EASE_OUT }}
                >
                  NEVER SLEEPS.
                </motion.span>
              </span>
            </h1>

            <motion.p
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.2, ease: EASE_OUT }}
              className="max-w-xl text-base leading-relaxed text-[#A6AFBA] sm:text-lg"
            >
              Real cybersecurity news, active vulnerabilities, and threat
              intelligence—explained in plain English for beginners and deep
              technical detail for security pros.
            </motion.p>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.26, ease: EASE_OUT }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <Link
                href="/news"
                className="inline-flex h-11 items-center gap-2 rounded-[3px] bg-[#B6FF56] px-6 text-sm font-semibold text-[#080B0D] transition-colors duration-150 hover:bg-[#C8FF7D]"
              >
                <span>Explore Latest News</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/pulse"
                className="inline-flex h-11 items-center gap-2 rounded-[3px] border border-[#B6FF56]/40 bg-[#0E1318] px-5 font-mono text-xs font-semibold text-[#B6FF56] transition-colors duration-150 hover:border-[#B6FF56] hover:bg-[#B6FF56]/10"
              >
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                <span>60-Sec Pulse Deck</span>
              </Link>
              <Link
                href="/intelligence"
                className="inline-flex h-11 items-center gap-2 rounded-[3px] border border-[#2A3948] bg-[#111820]/90 px-5 text-sm font-medium text-[#F4F7F8] transition-colors duration-150 hover:border-[#36D9E8]/60 hover:bg-[#17212A]"
              >
                <Radar className="h-4 w-4 text-[#36D9E8]" aria-hidden="true" />
                <span>Threat Intel</span>
              </Link>
            </motion.div>

            {/* Plain-English Genuine Telemetry Strip */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.34, delay: 0.32, ease: EASE_OUT }}
              className="grid grid-cols-2 gap-3 pt-3 sm:grid-cols-4"
            >
              <SpotlightCard accent="green" className="bg-[#0E1318]/90 p-3.5">
                <p className="font-mono text-[10px] text-[#A6AFBA] uppercase">
                  Live Stories
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-[#F4F7F8]">
                  <AnimatedCounter value={stats.publishedStories} />
                </p>
                <p className="mt-0.5 text-[11px] text-[#6E7B8A]">
                  Source-verified
                </p>
              </SpotlightCard>
              <SpotlightCard accent="green" className="bg-[#0E1318]/90 p-3.5">
                <p className="font-mono text-[10px] text-[#A6AFBA] uppercase">
                  Trusted Feeds
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-[#B6FF56]">
                  <AnimatedCounter value={stats.activeSources} />
                </p>
                <p className="mt-0.5 text-[11px] text-[#6E7B8A]">
                  Auto-synced 24/7
                </p>
              </SpotlightCard>
              <SpotlightCard accent="cyan" className="bg-[#0E1318]/90 p-3.5">
                <p className="font-mono text-[10px] text-[#A6AFBA] uppercase">
                  Tracked CVEs
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-[#36D9E8]">
                  <AnimatedCounter value={stats.trackedVulnerabilities} />
                </p>
                <p className="mt-0.5 text-[11px] text-[#6E7B8A]">
                  NIST NVD + CISA
                </p>
              </SpotlightCard>
              <SpotlightCard
                accent="critical"
                className="bg-[#0E1318]/90 p-3.5"
                title="CISA Known Exploited Vulnerabilities: flaws confirmed actively exploited in real-world attacks right now."
              >
                <p className="font-mono text-[10px] text-[#A6AFBA] uppercase">
                  Active Exploits
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-[#FF555D]">
                  <AnimatedCounter value={stats.knownExploitedCount} />
                </p>
                <p className="mt-0.5 text-[11px] text-[#6E7B8A]">
                  CISA KEV alerts
                </p>
              </SpotlightCard>
            </motion.div>
          </div>

          {/* Right Interactive 3D Wireframe Telemetry Globe */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.16, ease: EASE_OUT }}
            className="flex justify-center lg:col-span-5"
          >
            <SpotlightCard
              accent="cyan"
              className="w-full max-w-[380px] border-[#1D2833] bg-[#0B1015]/90 p-4"
            >
              <TelemetryGlobe
                activeSources={stats.activeSources}
                kevCount={stats.knownExploitedCount}
              />
              <div className="mt-2 flex items-center justify-between border-t border-[#1D2833] pt-2.5 font-mono text-[10px] text-[#A6AFBA]">
                <span>LIVE INTELLIGENCE NETWORK</span>
                <span className="text-[#B6FF56]">AUTO-SYNC ON</span>
              </div>
            </SpotlightCard>
          </motion.div>
        </div>
      </div>

      {/* Live Pulse Oscilloscope Ribbon */}
      <div className="mx-auto max-w-7xl">
        <PulseWaveform
          publishedStories={stats.publishedStories}
          activeSources={stats.activeSources}
          kevCount={stats.knownExploitedCount}
        />
      </div>
    </section>
  );
}
