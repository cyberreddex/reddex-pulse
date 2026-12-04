"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Zap, ShieldAlert, Crosshair, ArrowUpRight } from "lucide-react";
import { SpotlightCard } from "@/components/ui/spotlight-card";

const PATHWAYS = [
  {
    tag: "NEW TO CYBER?",
    title: "60-Second Rapid Pulse Deck",
    description:
      "Swipe or press arrow keys through plain-English briefings with zero jargon—flip to Technical mode anytime.",
    href: "/pulse",
    cta: "Launch Pulse Deck",
    accent: "green" as const,
    icon: Zap,
    iconColor: "text-[#B6FF56]",
  },
  {
    tag: "NEED TO PATCH FAST?",
    title: "Vulnerability Radar (KEV + NVD)",
    description:
      "See which software flaws hackers are actively exploiting right now, sorted by real CISA deadlines and CVSS risk.",
    href: "/vulnerabilities",
    cta: "Check Active Flaws",
    accent: "critical" as const,
    icon: ShieldAlert,
    iconColor: "text-[#FF555D]",
  },
  {
    tag: "SOC & RESEARCHERS",
    title: "Threat Intel & MITRE Matrix",
    description:
      "Explore official MITRE ATT&CK threat groups, malware families, campaigns, and actionable SOC detection playbooks.",
    href: "/intelligence",
    cta: "Open Intel Hub",
    accent: "cyan" as const,
    icon: Crosshair,
    iconColor: "text-[#36D9E8]",
  },
];

export function AudienceQuickstart() {
  const prefersReduced = useReducedMotion();

  return (
    <section aria-label="Choose your experience" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[#A6AFBA]">
          Quick Start · Choose How You Want to Read
        </p>
        <span className="font-mono text-[11px] text-[#6E7B8A]">
          Press <kbd className="rounded-[2px] border border-[#2A3948] bg-[#111820] px-1.5 py-0.5 text-[#F4F7F8]">⌘K</kbd> anytime to search everything
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {PATHWAYS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.href}
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                prefersReduced
                  ? undefined
                  : {
                      duration: 0.28,
                      delay: 0.1 + idx * 0.06,
                      ease: [0.23, 1, 0.32, 1],
                    }
              }
            >
              <Link href={item.href} className="block h-full">
                <SpotlightCard
                  accent={item.accent}
                  className="group flex h-full flex-col justify-between p-5 transition-colors duration-150 hover:bg-[#141D26]"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-semibold tracking-wider text-[#A6AFBA]">
                        {item.tag}
                      </span>
                      <Icon
                        className={`h-4 w-4 ${item.iconColor}`}
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#F4F7F8] group-hover:text-[#B6FF56] transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#A6AFBA]">
                      {item.description}
                    </p>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#F4F7F8] group-hover:text-[#B6FF56]">
                    <span>{item.cta}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                </SpotlightCard>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
