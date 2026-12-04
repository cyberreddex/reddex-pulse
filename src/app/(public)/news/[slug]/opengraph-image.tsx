import { ImageResponse } from "next/og";
import { getPublishedStoryBySlug } from "@/lib/data/public-queries";

export const alt = "REDDEx Pulse Cyber Intelligence Briefing";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function StoryOgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const story = await getPublishedStoryBySlug(slug);

  const headline =
    story?.editorialHeadline ?? "REDDEx Pulse — Cyber Intelligence Briefing";
  const category = story?.category?.name ?? "CYBERSECURITY WIRE";
  const summary =
    story?.shortSummary ??
    "Verified cybersecurity reporting with simple & technical breakdowns.";
  const importance = story?.importanceScore ?? 80;
  const cves =
    story?.entities
      .filter((e) => e.entityType === "CVE")
      .map((e) => e.entityValue)
      .slice(0, 2) ?? [];
  const accent = story?.isBreaking ? "#FF555D" : "#B6FF56";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#080B0D",
          color: "#F4F7F8",
          padding: "56px 64px",
          borderTop: `6px solid ${accent}`,
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Metadata */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span
              style={{
                padding: "6px 14px",
                backgroundColor: "#111820",
                border: "1px solid #2A3948",
                color: "#36D9E8",
                fontSize: "18px",
                fontWeight: 600,
              }}
            >
              {category.toUpperCase()}
            </span>
            {cves.map((cve) => (
              <span
                key={cve}
                style={{
                  padding: "6px 14px",
                  backgroundColor: "rgba(255, 85, 93, 0.16)",
                  border: "1px solid rgba(255, 85, 93, 0.5)",
                  color: "#FF555D",
                  fontSize: "18px",
                  fontWeight: 700,
                }}
              >
                {cve}
              </span>
            ))}
          </div>
          <span style={{ fontSize: "20px", fontWeight: 700, color: accent }}>
            IMP {importance}/100
          </span>
        </div>

        {/* Headline & Summary */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: headline.length > 75 ? "46px" : "56px",
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: "-0.025em",
            }}
          >
            {headline.slice(0, 140)}
          </div>
          <div
            style={{
              fontSize: "22px",
              color: "#A6AFBA",
              lineHeight: 1.4,
            }}
          >
            {summary.slice(0, 210)}
          </div>
        </div>

        {/* Footer Brand */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #1D2833",
            paddingTop: "22px",
          }}
        >
          <span style={{ fontSize: "24px", fontWeight: 800 }}>
            REDDEx <span style={{ color: "#B6FF56" }}>PULSE</span>
          </span>
          <span style={{ fontSize: "18px", color: "#6E7B8A" }}>
            SIMPLE + TECHNICAL BRIEFING · VERIFIED SOURCE ATTRIBUTION
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
