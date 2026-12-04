import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Shield, Cpu, Crosshair, Activity, AlertCircle } from "lucide-react";
import { getIntelligenceOverview, listPublishedStories } from "@/lib/data/public-queries";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { MitreKillChainMatrix } from "@/components/intel/mitre-killchain-matrix";
import { formatUtcTimestamp } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Threat Intelligence Hub",
  description:
    "Verifiable MITRE ATT&CK techniques, threat actor profiles, malware families, campaign records, and validated indicators with confidence and freshness tracking.",
  alternates: { canonical: "/intelligence" },
};

export const dynamic = "force-dynamic";

export default async function ThreatIntelligencePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const query = sp.q?.trim() || undefined;

  const [intel, relatedStories] = await Promise.all([
    getIntelligenceOverview(query),
    listPublishedStories({ categorySlug: "nation-state-apt", pageSize: 4 }),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-4 border-b border-[#1D2833] pb-6">
        <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#36D9E8]">
          <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Structured Threat Intelligence</span>
        </div>
        <h1 className="font-display text-3xl font-bold text-[#F4F7F8] sm:text-4xl">
          Threat Intelligence Hub
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#A6AFBA]">
          Evidence-backed adversary tracking aligned with MITRE ATT&CK. Attribution
          records explicitly surface confidence levels, source citations, and
          observation timestamps — unverified claims are never presented as confirmed fact.
        </p>

        <form action="/intelligence" method="get" className="flex max-w-xl gap-2 pt-2">
          <input
            type="search"
            name="q"
            defaultValue={query ?? ""}
            placeholder="Filter by MITRE ID (e.g. T1190), tactic, actor, malware, or IOC..."
            aria-label="Filter threat intelligence"
            className="h-10 flex-1 rounded-[3px] border border-[#243240] bg-[#0E1318] px-3 text-sm text-[#F4F7F8] placeholder:text-[#6E7B8A] focus:border-[#36D9E8] focus:outline-none"
          />
          <button
            type="submit"
            className="h-10 rounded-[3px] bg-[#36D9E8] px-4 text-xs font-semibold text-[#080B0D] hover:opacity-90 cursor-pointer"
          >
            Filter
          </button>
        </form>
      </header>

      {/* MITRE ATT&CK Techniques */}
      <section aria-labelledby="mitre-heading" className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#1D2833] pb-3">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[#B6FF56]" aria-hidden="true" />
            <h2 id="mitre-heading" className="font-display text-2xl font-bold text-[#F4F7F8]">
              MITRE ATT&CK Enterprise Techniques
            </h2>
          </div>
          <span className="font-mono text-xs text-[#6E7B8A]">
            {intel.techniques.length} official references
          </span>
        </div>

        {intel.techniques.length === 0 ? (
          <EmptyState
            title="No MITRE ATT&CK techniques match your filter"
            description="Clear the search filter to view all tracked MITRE ATT&CK Enterprise techniques."
            actionLabel="Reset Filter"
            actionHref="/intelligence"
          />
        ) : (
          <MitreKillChainMatrix techniques={intel.techniques} />
        )}
      </section>

      {/* Threat Actors, Malware Families & Campaigns */}
      <section className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-[#1D2833] pb-3">
            <Shield className="h-4 w-4 text-[#FF555D]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
              Threat Actor Profiles
            </h2>
          </div>
          {intel.threatActors.length === 0 ? (
            <EmptyState
              title="Synchronizing MITRE ATT&CK Threat Actor dossiers"
              description="Official MITRE ATT&CK intrusion-set dossiers synchronize automatically on schedule."
            />
          ) : (
            <div className="max-h-[680px] space-y-3 overflow-y-auto pr-1">
              {intel.threatActors.map((actor) => (
                <div
                  key={actor.id}
                  className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-4 space-y-2 transition-colors hover:border-[#2F4356]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#F4F7F8]">
                      {actor.name}
                    </h3>
                    <Badge tone="cyan">
                      Confidence: {actor.attributionConfidence}
                    </Badge>
                  </div>
                  {actor.aliases.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {actor.aliases.slice(0, 5).map((al) => (
                        <span
                          key={al}
                          className="rounded-[2px] border border-[#1D2833] bg-[#0E1318] px-1.5 py-0.5 font-mono text-[10px] text-[#A6AFBA]"
                        >
                          {al}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-xs leading-relaxed text-[#A6AFBA] line-clamp-3">
                    {actor.description}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 font-mono text-[10px] text-[#6E7B8A]">
                    <span>{actor.evidenceSummary}</span>
                    {actor.sourceReferences[0]?.url && (
                      <a
                        href={actor.sourceReferences[0].url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#B6FF56] hover:underline"
                      >
                        <span>MITRE Dossier</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-[#1D2833] pb-3">
            <Activity className="h-4 w-4 text-[#B6FF56]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
              Malware Families & Campaigns
            </h2>
          </div>
          {intel.malwareFamilies.length === 0 && intel.campaigns.length === 0 ? (
            <EmptyState
              title="Synchronizing MITRE ATT&CK Malware & Campaign dossiers"
              description="Official MITRE ATT&CK software and campaign records synchronize automatically on schedule."
            />
          ) : (
            <div className="max-h-[680px] space-y-3 overflow-y-auto pr-1">
              {intel.campaigns.slice(0, 6).map((camp) => (
                <div
                  key={camp.id}
                  className="rounded-[3px] border border-[#243240] bg-[#111820] p-4 space-y-1.5 transition-colors hover:border-[#36D9E8]/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#F4F7F8]">
                      {camp.name}
                    </h3>
                    <Badge tone="cyan">CAMPAIGN</Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-[#A6AFBA] line-clamp-3">
                    {camp.description}
                  </p>
                  {camp.sourceReferences[0]?.url && (
                    <a
                      href={camp.sourceReferences[0].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[10px] text-[#36D9E8] hover:underline"
                    >
                      <span>MITRE Campaign Ref</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              ))}
              {intel.malwareFamilies.map((mw) => (
                <div
                  key={mw.id}
                  className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-4 space-y-2 transition-colors hover:border-[#2F4356]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#F4F7F8]">
                      {mw.name}
                    </h3>
                    <Badge tone="warning">MALWARE</Badge>
                  </div>
                  {mw.platforms.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {mw.platforms.map((p) => (
                        <span
                          key={p}
                          className="rounded-[2px] border border-[#1D2833] bg-[#0E1318] px-1.5 py-0.5 font-mono text-[10px] text-[#36D9E8]"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-xs leading-relaxed text-[#A6AFBA] line-clamp-3">
                    {mw.description}
                  </p>
                  {mw.sourceReferences[0]?.url && (
                    <a
                      href={mw.sourceReferences[0].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[10px] text-[#B6FF56] hover:underline"
                    >
                      <span>MITRE Software Spec</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Validated Indicators of Compromise */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 border-b border-[#1D2833] pb-3">
          <AlertCircle className="h-4 w-4 text-[#36D9E8]" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
            Observed Indicators of Compromise (IOCs)
          </h2>
        </div>

        {intel.indicators.length === 0 ? (
          <EmptyState
            title="No validated IOC records loaded"
            description="Every IOC displayed on REDDEx Pulse requires a verifiable source URL, observation timestamp, and validation/expiration status. No synthetic indicators are displayed."
          />
        ) : (
          <div className="overflow-x-auto rounded-[3px] border border-[#1D2833] bg-[#111820]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#1D2833] bg-[#0E1318] font-mono text-[11px] text-[#A6AFBA] uppercase">
                <tr>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Indicator</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Confidence</th>
                  <th className="px-4 py-3">Last Observed</th>
                  <th className="px-4 py-3">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D2833]">
                {intel.indicators.map((ioc) => (
                  <tr key={ioc.id}>
                    <td className="px-4 py-3 font-mono">{ioc.iocType}</td>
                    <td className="px-4 py-3 font-mono text-[#F4F7F8]">{ioc.value}</td>
                    <td className="px-4 py-3">
                      <Badge tone={ioc.validationStatus === "VERIFIED" ? "accent" : "muted"}>
                        {ioc.validationStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono">{ioc.confidence}</td>
                    <td className="px-4 py-3 font-mono text-[#A6AFBA]">
                      {formatUtcTimestamp(ioc.lastObservedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <a
                        href={ioc.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#36D9E8] hover:underline"
                      >
                        {ioc.sourceName}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Related APT Intelligence Stories */}
      {relatedStories.items.length > 0 && (
        <section className="space-y-4 border-t border-[#1D2833] pt-8">
          <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
            Recent Nation-State & Threat Intelligence Coverage
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {relatedStories.items.map((st) => (
              <Link
                key={st.id}
                href={`/news/${st.slug}`}
                className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-4 hover:border-[#36D9E8]/50"
              >
                <p className="font-display font-semibold text-[#F4F7F8]">
                  {st.editorialHeadline}
                </p>
                <p className="mt-1 text-xs text-[#A6AFBA] line-clamp-2">
                  {st.shortSummary}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
