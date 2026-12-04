import { ImageResponse } from "next/og";

export const alt = "REDDEx Pulse — The Pulse of the Cyber World";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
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
          padding: "64px",
          border: "2px solid #1D2833",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "16px",
                height: "16px",
                backgroundColor: "#B6FF56",
              }}
            />
            <span style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em" }}>
              REDDEx <span style={{ color: "#B6FF56" }}>PULSE</span>
            </span>
          </div>
          <span style={{ fontSize: "18px", color: "#36D9E8", letterSpacing: "0.14em" }}>
            CYBER INTELLIGENCE WIRE
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "72px",
              fontWeight: 800,
              lineHeight: 1.04,
              letterSpacing: "-0.03em",
            }}
          >
            THE CYBER WORLD NEVER SLEEPS.
          </div>
          <div style={{ fontSize: "26px", color: "#A6AFBA", maxWidth: "920px", lineHeight: 1.4 }}>
            Verified cybersecurity news, CISA KEV & NIST NVD vulnerability monitoring, and dual-depth threat intelligence.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid #1D2833",
            paddingTop: "24px",
            fontSize: "18px",
            color: "#6E7B8A",
          }}
        >
          <span>VERIFIED PRIMARY SOURCES · ZERO FABRICATED INTEL</span>
          <span style={{ color: "#B6FF56" }}>PULSE.REDDEX</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
