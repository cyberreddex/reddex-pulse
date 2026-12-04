"use client";

import * as React from "react";
import { ExternalLink, Cpu, ShieldCheck, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { ScrambleText } from "@/components/ui/scramble-text";

export interface MatrixTechnique {
  id: string;
  mitreId: string;
  name: string;
  tactic: string;
  description: string;
  platforms: string[];
  detectionGuidance: string;
  mitreUrl: string;
}

export function MitreKillChainMatrix({
  techniques,
}: {
  techniques: MatrixTechnique[];
}) {
  const [selectedId, setSelectedId] = React.useState<string>(
    techniques[0]?.id ?? ""
  );

  // Group into ordered kill-chain columns by primary tactic
  const columns = React.useMemo(() => {
    const map = new Map<string, MatrixTechnique[]>();
    for (const t of techniques) {
      const primaryTactic = t.tactic.split("/")[0]?.trim() || t.tactic;
      const list = map.get(primaryTactic) ?? [];
      list.push(t);
      map.set(primaryTactic, list);
    }
    const order = [
      "Initial Access",
      "Execution",
      "Defense Evasion",
      "Persistence",
      "Privilege Escalation",
      "Credential Access",
      "Lateral Movement",
      "Impact",
    ];
    return Array.from(map.entries()).sort(([a], [b]) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      if (ia === -1 && ib === -1) return a.localeCompare(b);
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
  }, [techniques]);

  const active =
    techniques.find((t) => t.id === selectedId) ?? techniques[0] ?? null;

  if (techniques.length === 0) return null;

  return (
    <div className="space-y-5">
      {/* Tactic Columns Matrix */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {columns.map(([tactic, list], colIdx) => (
          <div
            key={tactic}
            className="rounded-[3px] border border-[#1D2833] bg-[#0E1318] overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[#1D2833] bg-[#111820] px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-[#36D9E8]">
                  0{colIdx + 1}
                </span>
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#F4F7F8]">
                  {tactic}
                </h3>
              </div>
              <span className="font-mono text-[10px] text-[#6E7B8A]">
                {list.length}
              </span>
            </div>

            <div className="divide-y divide-[#1D2833]">
              {list.map((tech) => {
                const isSelected = active?.id === tech.id;
                return (
                  <button
                    key={tech.id}
                    type="button"
                    onClick={() => setSelectedId(tech.id)}
                    className={`w-full p-3.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#17212A] border-l-2 border-l-[#B6FF56]"
                        : "hover:bg-[#111820]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-xs font-semibold ${
                          isSelected ? "text-[#B6FF56]" : "text-[#36D9E8]"
                        }`}
                      >
                        <ScrambleText text={tech.mitreId} />
                      </span>
                      <span className="font-mono text-[10px] text-[#6E7B8A]">
                        {tech.platforms.length} plat.
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[#F4F7F8] leading-snug">
                      {tech.name}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Technique Playbook Inspector */}
      {active && (
        <SpotlightCard accent="cyan" className="p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1D2833] pb-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="accent">{active.mitreId}</Badge>
                <Badge tone="cyan">{active.tactic}</Badge>
              </div>
              <h3 className="font-display text-xl font-bold text-[#F4F7F8]">
                {active.name}
              </h3>
            </div>
            <a
              href={active.mitreUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-[3px] border border-[#36D9E8]/45 bg-[#0E1318] px-3.5 font-mono text-xs text-[#36D9E8] hover:bg-[#36D9E8]/10"
            >
              <Cpu className="h-3.5 w-3.5" />
              <span>Official MITRE ATT&CK Spec</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <p className="text-sm leading-relaxed text-[#A6AFBA]">
                {active.description}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <Layers className="h-3.5 w-3.5 text-[#6E7B8A]" aria-hidden="true" />
                {active.platforms.map((plat) => (
                  <Badge key={plat} tone="muted">
                    {plat}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="rounded-[3px] border border-[#B6FF56]/25 bg-[#0E1318] p-4 space-y-2 lg:col-span-5">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-[#B6FF56]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>SOC Detection Playbook</span>
              </div>
              <p className="text-xs leading-relaxed text-[#F4F7F8]">
                {active.detectionGuidance ||
                  "Monitor endpoint telemetry and refer to MITRE ATT&CK data sources for detection coverage."}
              </p>
            </div>
          </div>
        </SpotlightCard>
      )}
    </div>
  );
}
