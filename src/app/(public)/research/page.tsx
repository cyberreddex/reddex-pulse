import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap, ExternalLink, Terminal, BookOpen, Shield } from "lucide-react";
import {
  getIntelligenceOverview,
  listPublishedStories,
} from "@/lib/data/public-queries";
import { StoryCard } from "@/components/news/story-card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = {
  title: "Research & Learning",
  description:
    "Accessible cybersecurity guides, defensive research coverage, and official MITRE ATT&CK and CVSS learning references for beginners and practitioners.",
  alternates: { canonical: "/research" },
};

export const dynamic = "force-dynamic";

const LEARNING_TRACKS = [
  {
    level: "BEGINNER",
    title: "How to Read a CVE & CVSS Advisory",
    summary:
      "Understand CVE identifiers, CVSS v3.1 base metrics (attack vector, complexity, privileges required), and why CISA KEV active exploitation matters more than raw score alone.",
    href: "/vulnerabilities",
    cta: "Inspect live CVEs in Vuln Radar",
    icon: BookOpen,
  },
  {
    level: "SOC ANALYST",
    title: "Mapping Incidents to MITRE ATT&CK",
    summary:
      "Connect breaking intrusion reports to standard tactics and techniques (Initial Access, Execution, Impact) to build durable detection rules rather than chasing short-lived IOCs.",
    href: "/intelligence",
    cta: "Explore MITRE ATT&CK references",
    icon: Terminal,
  },
  {
    level: "INCIDENT RESPONDER",
    title: "Using Dual-Mode Intelligence Briefings",
    summary:
      "Use Technical Breakdown mode during triage and switch to Simple Explanation mode when briefing executive leadership or non-security stakeholders.",
    href: "/news",
    cta: "Open verified briefings",
    icon: Shield,
  },
];

export default async function ResearchPage() {
  const [researchStories, intel] = await Promise.all([
    listPublishedStories({ categorySlug: "research-defense", pageSize: 6 }),
    getIntelligenceOverview(),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-3 border-b border-[#1D2833] pb-6">
        <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#36D9E8]">
          <GraduationCap className="h-4 w-4" aria-hidden="true" />
          <span>Education & Defensive Engineering</span>
        </div>
        <h1 className="font-display text-3xl font-bold text-[#F4F7F8] sm:text-4xl">
          Research & Learning
        </h1>
        <p className="max-w-3xl text-sm text-[#A6AFBA]">
          Making cybersecurity accessible without diluting technical rigor. Study
          foundational frameworks alongside verified defensive research.
        </p>
      </header>

      {/* Structured Learning Tracks */}
      <section aria-labelledby="tracks-heading" className="space-y-4">
        <h2 id="tracks-heading" className="font-display text-2xl font-bold text-[#F4F7F8]">
          Core Practitioner & Beginner Tracks
        </h2>
        <div className="grid gap-5 md:grid-cols-3">
          {LEARNING_TRACKS.map((track) => {
            const Icon = track.icon;
            return (
              <div
                key={track.title}
                className="flex flex-col justify-between rounded-[3px] border border-[#1D2833] bg-[#111820] p-6 space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge tone="cyan">{track.level}</Badge>
                    <Icon className="h-4 w-4 text-[#B6FF56]" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#F4F7F8]">
                    {track.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#A6AFBA]">
                    {track.summary}
                  </p>
                </div>
                <Link
                  href={track.href}
                  className="font-mono text-xs font-semibold text-[#B6FF56] hover:underline"
                >
                  {track.cta} →
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Defensive Research Articles */}
      <section aria-labelledby="research-stories-heading" className="space-y-4">
        <h2 id="research-stories-heading" className="font-display text-2xl font-bold text-[#F4F7F8]">
          Latest Research & Defense Stories
        </h2>
        {researchStories.items.length === 0 ? (
          <EmptyState
            title="No Research & Defense stories published yet"
            description="Published defensive engineering reports and research advisories appear here automatically as trusted feeds sync."
            actionLabel="Browse All News"
            actionHref="/news"
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {researchStories.items.map((st, idx) => (
              <StoryCard key={st.id} story={st} index={idx} />
            ))}
          </div>
        )}
      </section>

      {/* Official Reference Frameworks */}
      <section className="space-y-4 border-t border-[#1D2833] pt-8">
        <h2 className="font-display text-2xl font-bold text-[#F4F7F8]">
          Official Standards & Primary References
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {intel.techniques.slice(0, 6).map((tech) => (
            <a
              key={tech.id}
              href={tech.mitreUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-[3px] border border-[#1D2833] bg-[#0E1318] p-4 space-y-1.5 hover:border-[#36D9E8]/50"
            >
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="text-[#B6FF56]">{tech.mitreId}</span>
                <ExternalLink className="h-3 w-3 text-[#6E7B8A]" />
              </div>
              <p className="font-display text-sm font-semibold text-[#F4F7F8]">
                {tech.name}
              </p>
              <p className="text-xs text-[#A6AFBA] line-clamp-2">
                {tech.detectionGuidance}
              </p>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
