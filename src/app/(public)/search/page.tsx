import type { Metadata } from "next";
import Link from "next/link";
import { Search, ExternalLink } from "lucide-react";
import {
  getIntelligenceOverview,
  listCategoriesWithCounts,
  listPublishedStories,
  listVulnerabilities,
} from "@/lib/data/public-queries";
import { StoryCard } from "@/components/news/story-card";
import { Badge, severityToTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = {
  title: "Search Intelligence Archive",
  description:
    "Search verified cybersecurity stories, CVE vulnerabilities, MITRE ATT&CK techniques, threat actors, and malware across REDDEx Pulse.",
  alternates: { canonical: "/search" },
};

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    minImportance?: string;
    fromDate?: string;
    page?: string;
  }>;
}) {
  const sp = await searchParams;
  const query = sp.q?.trim() ?? "";
  const categorySlug = sp.category || undefined;
  const minImportance = sp.minImportance ? Number(sp.minImportance) : undefined;
  const fromDate =
    sp.fromDate && !Number.isNaN(Date.parse(sp.fromDate))
      ? new Date(sp.fromDate)
      : undefined;
  const page = Math.max(1, Number(sp.page ?? "1") || 1);
  const pageSize = 12;

  const [categories, storiesRes, vulnsRes, intelRes] = await Promise.all([
    listCategoriesWithCounts(),
    listPublishedStories({
      query: query || undefined,
      categorySlug,
      minImportance: Number.isFinite(minImportance) ? minImportance : undefined,
      fromDate,
      page,
      pageSize,
    }),
    query
      ? listVulnerabilities({ query, pageSize: 8 })
      : Promise.resolve({ items: [], totalItems: 0 }),
    query
      ? getIntelligenceOverview(query)
      : Promise.resolve({
          threatActors: [],
          malwareFamilies: [],
          campaigns: [],
          techniques: [],
          indicators: [],
        }),
  ]);

  const totalMatches =
    storiesRes.totalItems +
    vulnsRes.totalItems +
    intelRes.techniques.length +
    intelRes.threatActors.length +
    intelRes.malwareFamilies.length;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-4 border-b border-[#1D2833] pb-6">
        <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#B6FF56]">
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Unified Archive Search</span>
        </div>
        <h1 className="font-display text-3xl font-bold text-[#F4F7F8] sm:text-4xl">
          Search REDDEx Pulse
        </h1>

        <form action="/search" method="get" className="grid gap-3 md:grid-cols-12 pt-2">
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search headlines, CVE-2026-..., ransomware, MITRE T1190..."
            aria-label="Search query"
            className="h-10 rounded-[3px] border border-[#243240] bg-[#0E1318] px-3 text-sm text-[#F4F7F8] placeholder:text-[#6E7B8A] focus:border-[#B6FF56] focus:outline-none md:col-span-4"
          />
          <select
            name="category"
            defaultValue={categorySlug ?? ""}
            aria-label="Category filter"
            className="h-10 rounded-[3px] border border-[#243240] bg-[#0E1318] px-3 text-sm text-[#F4F7F8] md:col-span-2"
          >
            <option value="">All Desks</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            name="minImportance"
            defaultValue={sp.minImportance ?? ""}
            aria-label="Minimum importance filter"
            className="h-10 rounded-[3px] border border-[#243240] bg-[#0E1318] px-3 text-sm text-[#F4F7F8] md:col-span-2"
          >
            <option value="">Any Urgency</option>
            <option value="85">Critical (85+)</option>
            <option value="72">High Impact (72+)</option>
            <option value="50">Standard (50+)</option>
          </select>
          <input
            type="date"
            name="fromDate"
            defaultValue={sp.fromDate ?? ""}
            aria-label="Published after date"
            className="h-10 rounded-[3px] border border-[#243240] bg-[#0E1318] px-3 font-mono text-xs text-[#F4F7F8] md:col-span-2"
          />
          <button
            type="submit"
            className="h-10 rounded-[3px] bg-[#B6FF56] px-4 text-xs font-semibold text-[#080B0D] hover:bg-[#C8FF7D] md:col-span-2 cursor-pointer"
          >
            Search
          </button>
        </form>
      </header>

      <p className="font-mono text-xs text-[#A6AFBA]">
        {query ? (
          <>
            Found <strong className="text-[#F4F7F8]">{totalMatches}</strong> verified
            matches for &ldquo;{query}&rdquo;
          </>
        ) : (
          <>Showing {storiesRes.totalItems} verified published stories</>
        )}
      </p>

      {/* Matching CVEs */}
      {vulnsRes.items.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
            Matching Vulnerabilities ({vulnsRes.totalItems})
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {vulnsRes.items.map((v) => (
              <div
                key={v.id}
                className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={v.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-sm font-bold text-[#F4F7F8] hover:text-[#B6FF56]"
                  >
                    <span>{v.cveId}</span>
                    <ExternalLink className="h-3 w-3 text-[#36D9E8]" />
                  </a>
                  <div className="flex gap-1.5">
                    <Badge tone={severityToTone(v.severity)}>{v.severity}</Badge>
                    {v.isKev && <Badge tone="critical">KEV</Badge>}
                  </div>
                </div>
                <p className="text-xs text-[#A6AFBA] line-clamp-2">{v.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Matching MITRE ATT&CK Techniques */}
      {intelRes.techniques.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
            Matching MITRE ATT&CK Techniques ({intelRes.techniques.length})
          </h2>
          <div className="grid gap-3 md:grid-cols-3">
            {intelRes.techniques.map((t) => (
              <a
                key={t.id}
                href={t.mitreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-4 space-y-1 hover:border-[#36D9E8]"
              >
                <span className="font-mono text-xs text-[#B6FF56]">
                  {t.mitreId} · {t.tactic}
                </span>
                <p className="font-display text-sm font-semibold text-[#F4F7F8]">
                  {t.name}
                </p>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Matching Published Stories */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
          News Stories ({storiesRes.totalItems})
        </h2>
        {storiesRes.items.length === 0 ? (
          <EmptyState
            title="No matching published stories"
            description="Try broader keywords, search for a specific CVE ID, or explore all intelligence desks."
            actionLabel="Browse All News"
            actionHref="/news"
            secondaryLabel="Vulnerability Radar"
            secondaryHref="/vulnerabilities"
          />
        ) : (
          <div className="space-y-6">
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {storiesRes.items.map((st, idx) => (
                <StoryCard key={st.id} story={st} index={idx} />
              ))}
            </div>
            {Math.ceil(storiesRes.totalItems / pageSize) > 1 && (() => {
              const totalPages = Math.ceil(storiesRes.totalItems / pageSize);
              const buildPageHref = (p: number) => {
                const params = new URLSearchParams();
                if (query) params.set("q", query);
                if (categorySlug) params.set("category", categorySlug);
                if (sp.minImportance) params.set("minImportance", sp.minImportance);
                if (sp.fromDate) params.set("fromDate", sp.fromDate);
                params.set("page", String(p));
                return `/search?${params.toString()}`;
              };
              return (
                <nav
                  aria-label="Search results pagination"
                  className="flex items-center justify-between border-t border-[#1D2833] pt-5 font-mono text-xs"
                >
                  <span className="text-[#6E7B8A]">
                    Page {page} of {totalPages} ({storiesRes.totalItems} stories)
                  </span>
                  <div className="flex gap-2">
                    {page > 1 && (
                      <Link
                        href={buildPageHref(page - 1)}
                        className="rounded-[3px] border border-[#2A3948] bg-[#111820] px-3 py-1.5 text-[#F4F7F8] hover:border-[#B6FF56]"
                      >
                        Previous
                      </Link>
                    )}
                    {page < totalPages && (
                      <Link
                        href={buildPageHref(page + 1)}
                        className="rounded-[3px] border border-[#2A3948] bg-[#111820] px-3 py-1.5 text-[#F4F7F8] hover:border-[#B6FF56]"
                      >
                        Next
                      </Link>
                    )}
                  </div>
                </nav>
              );
            })()}
          </div>
        )}
      </section>
    </div>
  );
}
