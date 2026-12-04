import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, ShieldAlert, ArrowLeft, Newspaper } from "lucide-react";
import { getVulnerabilityDetailByCveId } from "@/lib/data/public-queries";
import { Badge, severityToTone } from "@/components/ui/badge";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { CopySocAlertButton } from "@/components/news/copy-soc-alert-button";
import { formatRelativeDate, formatUtcTimestamp } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ cveId: string }>;
}): Promise<Metadata> {
  const { cveId } = await params;
  const detail = await getVulnerabilityDetailByCveId(cveId);
  if (!detail) {
    return {
      title: "Vulnerability Not Found",
      robots: { index: false, follow: false },
    };
  }
  return {
    title: `${detail.cveId} — Vulnerability Intelligence`,
    description: `Official CVSS, CISA KEV active exploitation status, and verified REDDEx Pulse news coverage for ${detail.cveId}.`,
    alternates: { canonical: `/vulnerabilities/${detail.cveId}` },
  };
}

export default async function VulnerabilityDetailPage({
  params,
}: {
  params: Promise<{ cveId: string }>;
}) {
  const { cveId } = await params;
  const detail = await getVulnerabilityDetailByCveId(cveId);
  if (!detail) notFound();

  const v = detail.vulnerability;
  const nvdUrl = `https://nvd.nist.gov/vuln/detail/${detail.cveId}`;
  const cveOrgUrl = `https://www.cve.org/CVERecord?id=${detail.cveId}`;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/vulnerabilities"
        className="inline-flex items-center gap-1.5 font-mono text-xs text-[#A6AFBA] hover:text-[#B6FF56]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Vulnerability Radar</span>
      </Link>

      <SpotlightCard
        accent={v?.isKev || v?.severity === "CRITICAL" ? "critical" : "cyan"}
        className="p-6 sm:p-8 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#FF555D]" aria-hidden="true" />
            <h1 className="font-mono text-2xl font-bold text-[#F4F7F8] sm:text-3xl">
              {detail.cveId}
            </h1>
            {v && (
              <Badge tone={severityToTone(v.severity)}>
                {v.severity}
                {v.cvssV3Score !== null ? ` · CVSS ${v.cvssV3Score.toFixed(1)}` : ""}
              </Badge>
            )}
            {v?.isKev && <Badge tone="critical">CISA KEV · ACTIVELY EXPLOITED</Badge>}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <CopySocAlertButton
              payload={{
                title: v ? `${detail.cveId}: ${v.title}` : detail.cveId,
                severityLabel: v
                  ? `${v.severity}${v.cvssV3Score !== null ? ` · CVSS ${v.cvssV3Score.toFixed(1)}` : ""}${v.isKev ? " · CISA KEV" : ""}`
                  : "CVE ADVISORY",
                summary:
                  v?.description ??
                  `Vulnerability tracking dossier for ${detail.cveId}.`,
                cves: [detail.cveId],
                affected:
                  v && (v.affectedVendors.length > 0 || v.affectedProducts.length > 0)
                    ? [...v.affectedVendors, ...v.affectedProducts].join(", ")
                    : undefined,
                recommendations: v?.kevRequiredAction
                  ? [v.kevRequiredAction]
                  : ["Review official vendor advisory and NIST NVD record."],
                primarySourceUrl: nvdUrl,
                pulsePath: `/vulnerabilities/${detail.cveId}`,
              }}
            />
            <a
              href={nvdUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-[#2A3948] bg-[#0E1318] px-3 font-mono text-xs text-[#36D9E8] hover:border-[#36D9E8]"
            >
              <span>NIST NVD</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={cveOrgUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-[#2A3948] bg-[#0E1318] px-3 font-mono text-xs text-[#F4F7F8] hover:border-[#B6FF56]"
            >
              <span>CVE.org</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        {v ? (
          <>
            <p className="font-display text-lg font-semibold text-[#F4F7F8]">
              {v.title}
            </p>
            <p className="text-sm leading-relaxed text-[#A6AFBA]">
              {v.description}
            </p>

            {v.kevRequiredAction && (
              <div className="rounded-[3px] border border-[#FF555D]/40 bg-[#0E1318] p-4 space-y-1">
                <p className="font-mono text-[11px] font-semibold uppercase text-[#FF555D]">
                  CISA Binding Required Action
                </p>
                <p className="text-sm text-[#F4F7F8]">{v.kevRequiredAction}</p>
                {v.kevDueDate && (
                  <p className="font-mono text-xs text-[#F5B942]">
                    Due Date: {v.kevDueDate.toISOString().slice(0, 10)}
                  </p>
                )}
              </div>
            )}

            <div className="grid gap-3 border-t border-[#1D2833] pt-4 sm:grid-cols-2 lg:grid-cols-4 font-mono text-xs">
              <div className="rounded-[2px] border border-[#1D2833] bg-[#0E1318] p-3">
                <p className="text-[10px] text-[#6E7B8A] uppercase">Vendors</p>
                <p className="mt-1 text-[#F4F7F8]">
                  {v.affectedVendors.length > 0 ? v.affectedVendors.join(", ") : "See NVD"}
                </p>
              </div>
              <div className="rounded-[2px] border border-[#1D2833] bg-[#0E1318] p-3">
                <p className="text-[10px] text-[#6E7B8A] uppercase">Products</p>
                <p className="mt-1 text-[#F4F7F8]">
                  {v.affectedProducts.length > 0 ? v.affectedProducts.join(", ") : "See NVD"}
                </p>
              </div>
              <div className="rounded-[2px] border border-[#1D2833] bg-[#0E1318] p-3">
                <p className="text-[10px] text-[#6E7B8A] uppercase">CWE</p>
                <p className="mt-1 text-[#36D9E8]">
                  {v.cweIds.length > 0 ? v.cweIds.join(", ") : "Not classified"}
                </p>
              </div>
              <div className="rounded-[2px] border border-[#1D2833] bg-[#0E1318] p-3">
                <p className="text-[10px] text-[#6E7B8A] uppercase">Last Synced</p>
                <p className="mt-1 text-[#A6AFBA]">{formatUtcTimestamp(v.syncedAt)}</p>
              </div>
            </div>

            {v.cvssV3Vector && (
              <p className="font-mono text-xs text-[#6E7B8A]">
                CVSS v3.1 Vector: <span className="text-[#F4F7F8]">{v.cvssV3Vector}</span>
              </p>
            )}
          </>
        ) : (
          <div className="rounded-[3px] border border-[#243240] bg-[#0E1318] p-5 text-sm text-[#A6AFBA] space-y-2">
            <p>
              <strong>{detail.cveId}</strong> is referenced in REDDEx Pulse news
              coverage below, though it is not yet in our local 7-day NVD/CISA KEV
              window. Use the official NIST NVD or CVE.org links above to inspect
              live vendor scoring.
            </p>
          </div>
        )}
      </SpotlightCard>

      {/* Cross-Linked REDDEx Pulse Stories */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 border-b border-[#1D2833] pb-3">
          <Newspaper className="h-4 w-4 text-[#B6FF56]" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-[#F4F7F8]">
            REDDEx Pulse Coverage Mentioning {detail.cveId} ({detail.relatedStories.length})
          </h2>
        </div>

        {detail.relatedStories.length === 0 ? (
          <p className="rounded-[3px] border border-[#1D2833] bg-[#0E1318] p-5 text-sm text-[#A6AFBA]">
            No published REDDEx Pulse stories reference {detail.cveId} yet. When an
            ingested advisory mentions this CVE, it will cross-link here automatically.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {detail.relatedStories.map((st) => (
              <Link
                key={st.id}
                href={`/news/${st.slug}`}
                className="rounded-[3px] border border-[#1D2833] bg-[#111820] p-5 space-y-2 transition-colors hover:border-[#B6FF56]/60"
              >
                <div className="flex items-center justify-between font-mono text-[11px] text-[#6E7B8A]">
                  <span>IMP {st.importanceScore}</span>
                  <span>{formatRelativeDate(st.publishedAt)}</span>
                </div>
                <h3 className="font-display text-base font-bold text-[#F4F7F8] hover:text-[#B6FF56]">
                  {st.editorialHeadline}
                </h3>
                <p className="text-xs text-[#A6AFBA] line-clamp-3">
                  {st.shortSummary}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
