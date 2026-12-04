import * as React from "react";
import { cn } from "@/lib/utils";

export interface StoryCoverArtProps {
  slug: string;
  categorySlug?: string | null;
  categoryName?: string | null;
  importanceScore: number;
  isBreaking?: boolean;
  cves?: string[];
  variant?: "card" | "featured" | "hero" | "deck";
  className?: string;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededUnit(seed: number, step: number): number {
  const x = Math.sin(seed * 0.0001 + step * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

type VisualArchetype = "radar" | "topology" | "fracture" | "waveform";

function pickArchetype(categorySlug?: string | null): {
  archetype: VisualArchetype;
  primary: string;
  secondary: string;
  label: string;
} {
  switch (categorySlug) {
    case "vulnerabilities-zero-days":
      return {
        archetype: "radar",
        primary: "#FF555D",
        secondary: "#B6FF56",
        label: "VULN // VECTOR",
      };
    case "ransomware-extortion":
    case "data-breaches":
      return {
        archetype: "fracture",
        primary: "#FF555D",
        secondary: "#36D9E8",
        label: "INCIDENT // TELEMETRY",
      };
    case "nation-state-apt":
    case "malware-threats":
      return {
        archetype: "topology",
        primary: "#36D9E8",
        secondary: "#B6FF56",
        label: "THREAT // TOPOLOGY",
      };
    default:
      return {
        archetype: "waveform",
        primary: "#B6FF56",
        secondary: "#36D9E8",
        label: "INTEL // SIGNAL",
      };
  }
}

export function StoryCoverArt({
  slug,
  categorySlug,
  categoryName,
  importanceScore,
  isBreaking = false,
  cves = [],
  variant = "card",
  className,
}: StoryCoverArtProps) {
  const seed = hashSeed(slug);
  const theme = pickArchetype(categorySlug);
  const primary = isBreaking ? "#FF555D" : theme.primary;
  const secondary = theme.secondary;

  // Deterministic coordinates for SVG artwork
  const cx = Math.round(140 + seededUnit(seed, 1) * 320);
  const cy = Math.round(55 + seededUnit(seed, 2) * 110);
  const hexTag = (seed & 0xffffff).toString(16).toUpperCase().padStart(6, "0");

  const nodes = Array.from({ length: 9 }, (_, i) => ({
    x: Math.round(40 + seededUnit(seed, i * 3 + 10) * 520),
    y: Math.round(24 + seededUnit(seed, i * 3 + 11) * 172),
    r: i % 3 === 0 ? 3.5 : 2,
  }));

  const wavePath = (() => {
    const pts: string[] = [];
    const amp = 18 + (importanceScore / 100) * 28;
    const freq = 0.02 + seededUnit(seed, 40) * 0.018;
    const phase = seededUnit(seed, 41) * Math.PI * 2;
    for (let x = 0; x <= 600; x += 12) {
      const y =
        110 +
        Math.sin(x * freq + phase) * amp +
        Math.cos(x * freq * 2.3) * (amp * 0.35);
      pts.push(`${x === 0 ? "M" : "L"} ${x} ${y.toFixed(1)}`);
    }
    return pts.join(" ");
  })();

  const heightClass =
    variant === "hero"
      ? "h-52 sm:h-64"
      : variant === "featured"
      ? "h-48 sm:h-56"
      : variant === "deck"
      ? "h-40 sm:h-44"
      : "h-36";

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden border-b border-[#1D2833] bg-[#0A0F14] select-none",
        heightClass,
        className
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 600 220"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        <defs>
          <radialGradient id={`g-${hexTag}`} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor={primary} stopOpacity="0.28" />
            <stop offset="65%" stopColor={secondary} stopOpacity="0.06" />
            <stop offset="100%" stopColor="#080B0D" stopOpacity="0" />
          </radialGradient>
          <pattern
            id={`grid-${hexTag}`}
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="#1D2833"
              strokeWidth="0.7"
            />
          </pattern>
        </defs>

        {/* Subtle architectural grid */}
        <rect width="600" height="220" fill={`url(#grid-${hexTag})`} />

        {/* Focal glow */}
        <circle cx={cx} cy={cy} r="175" fill={`url(#g-${hexTag})`} />

        {/* Archetype 1: Tactical Radar (Vulnerabilities / Zero-Days) */}
        {theme.archetype === "radar" && (
          <g>
            {[34, 68, 102, 138].map((radius) => (
              <circle
                key={radius}
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke={radius === 68 ? primary : "#243240"}
                strokeOpacity={radius === 68 ? 0.65 : 0.7}
                strokeWidth={radius === 68 ? 1.25 : 0.8}
                strokeDasharray={radius === 102 ? "4 6" : undefined}
              />
            ))}
            <line
              x1={cx - 160}
              y1={cy}
              x2={cx + 160}
              y2={cy}
              stroke="#243240"
              strokeWidth="0.8"
            />
            <line
              x1={cx}
              y1={cy - 130}
              x2={cx}
              y2={cy + 130}
              stroke="#243240"
              strokeWidth="0.8"
            />
            {/* Sweep wedge */}
            <path
              d={`M ${cx} ${cy} L ${cx + 125} ${cy - 45} A 133 133 0 0 1 ${cx + 118} ${cy + 58} Z`}
              fill={primary}
              fillOpacity="0.14"
            />
            <circle cx={cx} cy={cy} r="4.5" fill={primary} />
            <circle cx={cx + 68} cy={cy - 22} r="3" fill={secondary} />
          </g>
        )}

        {/* Archetype 2: Threat Topology Mesh (APT / Malware) */}
        {theme.archetype === "topology" && (
          <g>
            {nodes.map((node, idx) => {
              const next = nodes[(idx + 1) % nodes.length]!;
              const skip = nodes[(idx + 3) % nodes.length]!;
              return (
                <g key={idx}>
                  <line
                    x1={node.x}
                    y1={node.y}
                    x2={next.x}
                    y2={next.y}
                    stroke={idx % 2 === 0 ? primary : "#2A3948"}
                    strokeOpacity={idx % 2 === 0 ? 0.55 : 0.7}
                    strokeWidth="1"
                  />
                  <line
                    x1={node.x}
                    y1={node.y}
                    x2={skip.x}
                    y2={skip.y}
                    stroke={secondary}
                    strokeOpacity="0.22"
                    strokeWidth="0.8"
                    strokeDasharray="3 4"
                  />
                </g>
              );
            })}
            {nodes.map((node, idx) => (
              <circle
                key={`n-${idx}`}
                cx={node.x}
                cy={node.y}
                r={node.r}
                fill={idx % 3 === 0 ? secondary : primary}
              />
            ))}
          </g>
        )}

        {/* Archetype 3: Architectural Fracture Blocks (Ransomware / Breaches) */}
        {theme.archetype === "fracture" && (
          <g>
            {Array.from({ length: 14 }, (_, i) => {
              const x = 30 + i * 39;
              const barH = Math.round(28 + seededUnit(seed, i + 70) * 125);
              const y = 188 - barH;
              const highlighted = i % 4 === 1;
              return (
                <rect
                  key={i}
                  x={x}
                  y={y}
                  width="24"
                  height={barH}
                  fill={highlighted ? primary : "#141E28"}
                  fillOpacity={highlighted ? 0.28 : 0.85}
                  stroke={highlighted ? primary : "#243240"}
                  strokeWidth="1"
                />
              );
            })}
            <line
              x1="20"
              y1={cy}
              x2="580"
              y2={cy}
              stroke={secondary}
              strokeOpacity="0.6"
              strokeWidth="1"
              strokeDasharray="6 4"
            />
          </g>
        )}

        {/* Archetype 4: Signal Waveform Matrix (Cloud / Research / Policy) */}
        {theme.archetype === "waveform" && (
          <g>
            <path
              d={wavePath}
              fill="none"
              stroke={primary}
              strokeWidth="2"
              strokeOpacity="0.85"
            />
            <path
              d={wavePath}
              fill="none"
              stroke={secondary}
              strokeWidth="1"
              strokeOpacity="0.4"
              transform="translate(0, 14)"
            />
            <path
              d={wavePath}
              fill="none"
              stroke="#2A3948"
              strokeWidth="1"
              transform="translate(0, -14)"
            />
          </g>
        )}

        {/* Corner technical registration brackets */}
        <path d="M 14 28 L 14 14 L 28 14" fill="none" stroke={primary} strokeWidth="1.2" strokeOpacity="0.7" />
        <path d="M 572 14 L 586 14 L 586 28" fill="none" stroke="#2A3948" strokeWidth="1.2" />
        <path d="M 14 192 L 14 206 L 28 206" fill="none" stroke="#2A3948" strokeWidth="1.2" />
        <path d="M 572 206 L 586 206 L 586 192" fill="none" stroke={secondary} strokeWidth="1.2" strokeOpacity="0.7" />
      </svg>

      {/* Subtle scanlines */}
      <div className="editorial-scanlines pointer-events-none absolute inset-0" />

      {/* Top-left editorial wire stamp */}
      <div className="pointer-events-none absolute top-3 left-3.5 flex items-center gap-2 font-mono text-[10px] tracking-wider">
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: primary }}
        />
        <span className="text-[#F4F7F8]/85 uppercase">
          {categoryName ? categoryName : theme.label}
        </span>
      </div>

      {/* Top-right hex signature */}
      <div className="pointer-events-none absolute top-3 right-3.5 font-mono text-[10px] text-[#6E7B8A]">
        SIG::{hexTag}
      </div>

      {/* Bottom watermark bar: CVE or Importance telemetry */}
      <div className="pointer-events-none absolute inset-x-3.5 bottom-2.5 flex items-center justify-between gap-2 font-mono text-[10px]">
        <span className="truncate text-[#A6AFBA]">
          {cves.length > 0 ? cves.slice(0, 2).join(" · ") : theme.label}
        </span>
        <div className="flex items-center gap-1.5">
          <div className="h-1 w-14 overflow-hidden bg-[#17212A]">
            <div
              className="h-full"
              style={{
                width: `${Math.max(10, Math.min(100, importanceScore))}%`,
                backgroundColor: primary,
              }}
            />
          </div>
          <span className="text-[#F4F7F8]">IMP {importanceScore}</span>
        </div>
      </div>
    </div>
  );
}
