import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert, ExternalLink } from "lucide-react";
import {
  getVulnerabilitySeverityBreakdown,
  listVulnerabilities,
} from "@/lib/data/public-queries";
import { Badge, severityToTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { VulnSeverityRadar } from "@/components/intel/vuln-severity-radar";
import { formatUtcTimestamp } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Vulnerability Radar — CISA KEV & NIST NVD",
  description:
    "Live-synced CISA Known Exploited Vulnerabilities (KEV) and NIST NVD CVE records with CVSS scores, affected vendors, and official remediation links.",
  alternates: { canonical: "/vulnerabilities" },
};

export const dynamic = "force-dynamic";

export default async function VulnerabilitiesPage({
  searchParams,
}: {
  searchParams: Promise<{
    kevOnly?: string;
    severity?: string;
    q?: string;
    page?: string;
  }>;
}) {
  const sp = await searchParams;
  const kevOnly = sp.kevOnly === "true";
  const severity = sp.severity || undefined;
  const query = sp.q?.trim() || undefined;
  const page = Math.max(1, Number(sp.page ?? "1") || 1);

  const [{ items, totalItems }, breakdown] = await Promise.all([
    listVulnerabilities({
      page,
      pageSize: 20,
      kevOnly,
      severity,
      query,
    }),
    getVulnerabilitySeverityBreakdown(),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / 20));

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-4 border-b border-[#1D2833] pb-6">
        <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#FF555D]">
          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Official CISA KEV & NIST NVD Feed</span>
        </div>
        <h1 className="font-display text-3xl font-bold text-[#F4F7F8] sm:text-4xl">
          Vulnerability Radar
        </h1>
        <p className="max-w-3xl text-sm text-[#A6AFBA]">
          Authoritative CVE monitoring synchronized directly from the CISA Known
          Exploited Vulnerabilities catalog and NIST National Vulnerability Database.
          No invented CVEs or fabricated scores.
        </p>

        {/* Filter Bar */}
        <form
          action="/vulnerabilities"
          method="get"
          className="flex flex-wrap items-center gap-2.5 pt-2"
        >
          <input
            type="search"
            name="q"
            defaultValue={query ?? ""}
            placeholder="Search CVE-2026-..., vendor, or description..."
            aria-label="Search vulnerabilities"
            className="h-10 min-w-[240px] flex-1 rounded-[3px] border border-[#243240] bg-[#0E1318] px-3 text-sm text-[#F4F7F8] placeholder:text-[#6E7B8A] focus:border-[#B6FF56] focus:outline-none"
          />
          <select
            name="severity"
            defaultValue={severity ?? ""}
            aria-label="Filter by severity"
            className="h-10 rounded-[3px] border border-[#243240] bg-[#0E1318] px-3 text-sm text-[#F4F7F8]"
          >
            <option value="">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <label className="inline-flex h-10 items-center gap-2 rounded-[3px] border border-[#243240] bg-[#0E1318] px-3 text-xs text-[#F4F7F8] cursor-pointer">
            <input
              type="checkbox"
              name="kevOnly"
              value="true"
              defaultChecked={kevOnly}
              className="accent-[#FF555D]"
            />
            <span>CISA KEV Only</span>
          </label>
          <button
            type="submit"
            className="h-10 rounded-[3px] bg-[#B6FF56] px-4 text-xs font-semibold text-[#080B0D] hover:bg-[#C8FF7D] cursor-pointer"
          >
            Apply Filters
          </button>
        </form>
      </header>

      <VulnSeverityRadar
        breakdown={breakdown}
        activeSeverity={severity}
        kevOnly={kevOnly}
      />

      {items.length === 0 ? (
        <EmptyState
          title="No vulnerability records found"
          description="No synced CVEs match your current filter. Official CISA KEV and NIST NVD records synchronize automatically in the background."
          actionLabel="Reset Filters"
          actionHref="/vulnerabilities"
          secondaryLabel="Threat Intelligence Hub"
          secondaryHref="/intelligence"
        />
      ) : (
        <div className="space-y-4">
          <p className="font-mono text-xs text-[#6E7B8A]">
            Showing {items.length} of {totalItems} verified CVE records
          </p>

          <div className="divide-y divide-[#1D2833] rounded-[3px] border border-[#1D2833] bg-[#111820]">
            {items.map((v) => (
              <div key={v.id} className="p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/vulnerabilities/${v.cveId}`}
                      className="font-mono text-base font-bold text-[#F4F7F8] hover:text-[#B6FF56]"
                    >
                      {v.cveId}
                    </Link>
                    <a
                      href={v.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${v.cveId} on NIST NVD`}
                      className="text-[#36D9E8] hover:text-[#B6FF56]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <Badge tone={severityToTone(v.severity)}>
                      {v.severity}
                      {v.cvssV3Score !== null ? ` · CVSS ${v.cvssV3Score.toFixed(1)}` : ""}
                    </Badge>
                    {v.isKev && <Badge tone="critical">CISA KEV · ACTIVELY EXPLOITED</Badge>}
                    {v.kevRansomwareUse && v.kevRansomwareUse !== "Unknown" && (
                      <Badge tone="warning">Ransomware: {v.kevRansomwareUse}</Badge>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-[#6E7B8A]">
                    Source: {v.sourceName} · Synced {formatUtcTimestamp(v.syncedAt)}
                  </span>
                </div>

                <h2 className="font-display text-base font-semibold text-[#F4F7F8]">
                  {v.title}
                </h2>
                <p className="text-sm leading-relaxed text-[#A6AFBA]">{v.description}</p>

                <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-[11px] text-[#6E7B8A]">
                  {v.affectedVendors.length > 0 && (
                    <span>
                      Vendor:{" "}
                      <strong className="text-[#F4F7F8]">
                        {v.affectedVendors.join(", ")}
                      </strong>
                    </span>
                  )}
                  {v.affectedProducts.length > 0 && (
                    <span>
                      Product:{" "}
                      <strong className="text-[#F4F7F8]">
                        {v.affectedProducts.join(", ")}
                      </strong>
                    </span>
                  )}
                  {v.kevDueDate && (() => {
                    const daysLeft = Math.ceil(
                      (v.kevDueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                    );
                    return (
                      <span
                        className={
                          daysLeft < 0
                            ? "text-[#FF555D] font-semibold"
                            : daysLeft <= 14
                            ? "text-[#F5B942] font-semibold"
                            : "text-[#36D9E8]"
                        }
                      >
                        CISA Due: {v.kevDueDate.toISOString().slice(0, 10)} (
                        {daysLeft < 0
                          ? `OVERDUE ${Math.abs(daysLeft)}d`
                          : `${daysLeft}d remaining`}
                        )
                      </span>
                    );
                  })()}
                  {v.cweIds.length > 0 && <span>{v.cweIds.join(", ")}</span>}
                </div>

                {v.kevRequiredAction && (
                  <div className="rounded-[2px] border border-[#FF555D]/25 bg-[#0E1318] p-3 text-xs text-[#F4F7F8]">
                    <span className="font-mono text-[10px] uppercase text-[#FF555D]">
                      CISA Required Action:{" "}
                    </span>
                    {v.kevRequiredAction}
                  </div>
                )}
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <nav className="flex items-center justify-between pt-4 font-mono text-xs">
              <span className="text-[#6E7B8A]">
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                {page > 1 && (
                  <Link
                    href={`/vulnerabilities?page=${page - 1}${kevOnly ? "&kevOnly=true" : ""}${severity ? `&severity=${severity}` : ""}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
                    className="rounded-[3px] border border-[#2A3948] bg-[#111820] px-3 py-1.5 text-[#F4F7F8]"
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/vulnerabilities?page=${page + 1}${kevOnly ? "&kevOnly=true" : ""}${severity ? `&severity=${severity}` : ""}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
                    className="rounded-[3px] border border-[#2A3948] bg-[#111820] px-3 py-1.5 text-[#F4F7F8]"
                  >
                    Next
                  </Link>
                )}
              </div>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
