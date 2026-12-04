import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, ShieldAlert, BookMarked, Cpu } from "lucide-react";
import {
  getCyberPostureSnapshot,
  getGenuinePlatformStats,
  getIntelligenceOverview,
  getWireHealthSnapshot,
  listCategoriesWithCounts,
  listPublishedBriefings,
  listPublishedStories,
  listTrendingTags,
  listVulnerabilities,
} from "@/lib/data/public-queries";
import { HeroSection } from "@/components/news/hero-section";
import { BreakingTicker } from "@/components/layout/breaking-ticker";
import { CyberPostureGauge } from "@/components/intel/cyber-posture-gauge";
import { AudienceQuickstart } from "@/components/news/audience-quickstart";
import { HomepageFeedExplorer } from "@/components/news/homepage-feed-explorer";
import { StoryCard } from "@/components/news/story-card";
import { NewsletterForm } from "@/components/news/newsletter-form";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { Badge, severityToTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { triggerBackgroundSyncIfStale } from "@/lib/workflow/auto-scheduler";
import { formatRelativeDate } from "@/lib/utils";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  triggerBackgroundSyncIfStale();
  const [
    stats,
    wireHealth,
    posture,
    breakingRes,
    featuredRes,
    latestRes,
    categories,
    trendingTags,
    vulnsRes,
    intelOverview,
    dailyBriefings,
  ] = await Promise.all([
    getGenuinePlatformStats(),
    getWireHealthSnapshot(),
    getCyberPostureSnapshot(),
    listPublishedStories({ breakingOnly: true, pageSize: 8 }),
    listPublishedStories({ featuredOnly: true, pageSize: 3, sort: "importance" }),
    listPublishedStories({ pageSize: 18, sort: "latest" }),
    listCategoriesWithCounts(),
    listTrendingTags(12),
    listVulnerabilities({ pageSize: 5 }),
    getIntelligenceOverview(),
    listPublishedBriefings("DAILY", 1),
  ]);

  const tickerItems =
    breakingRes.items.length > 0
      ? breakingRes.items.map((s) => ({
          slug: s.slug,
          headline: s.editorialHeadline,
          categoryName: s.category?.name,
          isBreaking: true,
        }))
      : latestRes.items.slice(0, 6).map((s) => ({
          slug: s.slug,
          headline: s.editorialHeadline,
          categoryName: s.category?.name,
        }));

  // If no stories are explicitly marked featured, promote top importance published stories
  const featuredStories =
    featuredRes.items.length > 0
      ? featuredRes.items
      : latestRes.items.slice(0, 3);
  const featuredIds = new Set(featuredStories.map((s) => s.id));
  const nonFeaturedStories = latestRes.items.filter((s) => !featuredIds.has(s.id));
  const latestDaily = dailyBriefings[0] ?? null;

  return (
    <div>
      {/* B. Hero Section */}
      <HeroSection stats={stats} />

      {/* C. Breaking Cyber News Ticker */}
      <BreakingTicker items={tickerItems} wireHealth={wireHealth} />

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6 lg:px-8">
        {/* Real-Data Cyber Posture Gauge */}
        <CyberPostureGauge posture={posture} />

        {/* Quick Start Audience Doorways */}
        <AudienceQuickstart />

        {/* D. Featured Stories Editorial Grid */}
        <ScrollReveal>
        <section aria-labelledby="featured-heading" className="space-y-6">
          <div className="flex items-end justify-between border-b border-[#1D2833] pb-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#B6FF56]">
                Editorial Front Page
              </p>
              <h2
                id="featured-heading"
                className="mt-1 font-display text-2xl font-bold text-[#F4F7F8] sm:text-3xl"
              >
                Featured Intelligence Stories
              </h2>
            </div>
            <Link
              href="/news"
              className="inline-flex items-center gap-1 font-mono text-xs text-[#A6AFBA] hover:text-[#B6FF56]"
            >
              <span>All coverage</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {featuredStories.length === 0 ? (
            <EmptyState
              title="Autonomous intelligence wire is syncing"
              description="REDDEx Pulse continuously fetches trusted cybersecurity feeds, validates sources, and publishes verified dispatches automatically. Refresh shortly or explore the Vulnerability Radar."
              actionLabel="Browse Vulnerability Radar"
              actionHref="/vulnerabilities"
              secondaryLabel="Threat Intelligence Hub"
              secondaryHref="/intelligence"
            />
          ) : (
            <div className="grid gap-5 lg:grid-cols-12">
              {featuredStories[0] && (
                <div className="lg:col-span-7">
                  <StoryCard story={featuredStories[0]} featured index={0} />
                </div>
              )}
              <div className="flex flex-col gap-5 lg:col-span-5">
                {featuredStories.slice(1, 3).map((story, idx) => (
                  <StoryCard key={story.id} story={story} index={idx + 1} />
                ))}
              </div>
            </div>
          )}
        </section>
        </ScrollReveal>

        {/* E. Latest Cyber News + F. Category Navigation + G. Trending Topics */}
        <ScrollReveal>
        <section aria-labelledby="latest-heading" className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <HomepageFeedExplorer
              stories={latestRes.items}
              defaultStories={nonFeaturedStories.length > 0 ? nonFeaturedStories : latestRes.items}
            />
          </div>

          {/* Right Rail: Category Navigation & Trending Topics */}
          <aside className="space-y-8 lg:col-span-4">
            {/* F. Category Navigation */}
            <div className="rounded-[3px] border border-[#1D2833] bg-[#0E1318] p-5 space-y-4">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F7F8]">
                Intelligence Desks
              </h3>
              <ul className="divide-y divide-[#1D2833]">
                {categories.map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={`/category/${cat.slug}`}
                      className="flex items-center justify-between py-2.5 text-sm text-[#A6AFBA] transition-colors hover:text-[#B6FF56]"
                    >
                      <span>{cat.name}</span>
                      <span className="font-mono text-xs text-[#6E7B8A]">
                        {cat.storyCount}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* G. Trending Topics */}
            <div className="rounded-[3px] border border-[#1D2833] bg-[#0E1318] p-5 space-y-4">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F7F8]">
                Trending Topics
              </h3>
              {trendingTags.length === 0 ? (
                <p className="text-xs text-[#6E7B8A]">
                  Topic tags populate automatically from published, source-validated stories.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {trendingTags.map((tag) => (
                    <Link
                      key={tag.id}
                      href={`/search?q=${encodeURIComponent(tag.name)}`}
                      className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#243240] bg-[#111820] px-2.5 py-1 font-mono text-xs text-[#F4F7F8] hover:border-[#B6FF56] hover:text-[#B6FF56]"
                    >
                      <span>#{tag.name}</span>
                      <span className="text-[10px] text-[#6E7B8A]">
                        {tag.storyCount}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </section>
        </ScrollReveal>

        {/* H. Threat Intelligence Snapshot + I. Vulnerability Highlights */}
        <ScrollReveal>
        <section className="grid gap-8 lg:grid-cols-12">
          {/* I. Vulnerability Highlights */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-end justify-between border-b border-[#1D2833] pb-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#FF555D]">
                  CISA KEV & NIST NVD
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#F4F7F8]">
                  Vulnerability Highlights
                </h2>
              </div>
              <Link
                href="/vulnerabilities"
                className="inline-flex items-center gap-1 font-mono text-xs text-[#36D9E8] hover:underline"
              >
                <span>Open Vuln Radar</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {vulnsRes.items.length === 0 ? (
              <EmptyState
                title="Synchronizing official CISA KEV & NIST NVD feeds"
                description="Official vulnerability records sync automatically on schedule. Check back shortly or browse MITRE ATT&CK references."
                actionLabel="Explore Threat Intelligence"
                actionHref="/intelligence"
                icon={<ShieldAlert className="h-5 w-5 text-[#FF555D]" />}
              />
            ) : (
              <div className="divide-y divide-[#1D2833] rounded-[3px] border border-[#1D2833] bg-[#111820]">
                {vulnsRes.items.map((v) => (
                  <div key={v.id} className="p-4 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/vulnerabilities/${v.cveId}`}
                          className="font-mono text-sm font-semibold text-[#F4F7F8] hover:text-[#B6FF56]"
                        >
                          {v.cveId}
                        </Link>
                        <Badge tone={severityToTone(v.severity)}>
                          {v.severity}
                          {v.cvssV3Score !== null ? ` · ${v.cvssV3Score.toFixed(1)}` : ""}
                        </Badge>
                        {v.isKev && <Badge tone="critical">CISA KEV</Badge>}
                      </div>
                      <span className="font-mono text-[11px] text-[#6E7B8A]">
                        {formatRelativeDate(v.publishedAt)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#F4F7F8] line-clamp-1">
                      {v.title}
                    </p>
                    <p className="text-xs text-[#A6AFBA] line-clamp-2">
                      {v.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* H. Threat Intelligence Snapshot */}
          <div className="space-y-4 lg:col-span-5">
            <div className="flex items-end justify-between border-b border-[#1D2833] pb-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#36D9E8]">
                  ATT&CK & Adversary Reference
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#F4F7F8]">
                  Threat Intel Snapshot
                </h2>
              </div>
              <Link
                href="/intelligence"
                className="inline-flex items-center gap-1 font-mono text-xs text-[#36D9E8] hover:underline"
              >
                <span>Full Hub</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-5 space-y-4">
              <div className="flex items-center gap-2 font-mono text-xs text-[#A6AFBA]">
                <Cpu className="h-4 w-4 text-[#36D9E8]" aria-hidden="true" />
                <span>Tracked MITRE ATT&CK Techniques</span>
              </div>
              <ul className="space-y-2.5">
                {intelOverview.techniques.slice(0, 5).map((tech) => (
                  <li
                    key={tech.id}
                    className="rounded-[2px] border border-[#1D2833] bg-[#0E1318] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <a
                        href={tech.mitreUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-xs font-semibold text-[#B6FF56] hover:underline"
                      >
                        {tech.mitreId} — {tech.name}
                      </a>
                      <span className="font-mono text-[10px] text-[#36D9E8]">
                        {tech.tactic}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#A6AFBA] line-clamp-2">
                      {tech.description}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
        </ScrollReveal>

        {/* J. Daily Cyber Briefing */}
        <ScrollReveal>
        <section aria-labelledby="daily-briefing-heading" className="space-y-4">
          <div className="flex items-end justify-between border-b border-[#1D2833] pb-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#B6FF56]">
                Curated Digest
              </p>
              <h2
                id="daily-briefing-heading"
                className="mt-1 font-display text-2xl font-bold text-[#F4F7F8]"
              >
                Daily Cyber Briefing
              </h2>
            </div>
            <div className="flex items-center gap-4 font-mono text-xs">
              <Link href="/briefings/daily" className="text-[#B6FF56] hover:underline">
                Daily Archive
              </Link>
              <Link href="/briefings/weekly" className="text-[#36D9E8] hover:underline">
                Weekly Archive
              </Link>
            </div>
          </div>

          {latestDaily ? (
            <div className="rounded-[3px] border border-[#243240] bg-[#111820] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone="accent">DAILY BRIEFING</Badge>
                <span className="font-mono text-xs text-[#6E7B8A]">
                  Published {formatRelativeDate(latestDaily.publishedAt)}
                </span>
              </div>
              <h3 className="font-display text-xl font-bold text-[#F4F7F8]">
                {latestDaily.title}
              </h3>
              <p className="max-w-3xl text-sm leading-relaxed text-[#A6AFBA]">
                {latestDaily.executiveSummary}
              </p>
              <Link
                href="/briefings/daily"
                className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#B6FF56] hover:underline"
              >
                <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Read full briefing ({latestDaily.storyIds.length} verified reports)</span>
              </Link>
            </div>
          ) : (
            <EmptyState
              title="Next Daily Briefing is compiling"
              description="Daily and Weekly briefings compile and publish automatically once verified stories populate the active reporting window."
              actionLabel="View Daily Briefings"
              actionHref="/briefings/daily"
              secondaryLabel="Editorial Policy"
              secondaryHref="/editorial-policy"
            />
          )}
        </section>
        </ScrollReveal>

        {/* K. Newsletter Subscription */}
        <ScrollReveal>
          <NewsletterForm />
        </ScrollReveal>
      </div>
    </div>
  );
}
