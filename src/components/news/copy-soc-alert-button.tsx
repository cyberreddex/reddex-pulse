"use client";

import * as React from "react";
import { Terminal, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export interface SocAlertPayload {
  title: string;
  severityLabel: string;
  summary: string;
  cves?: string[];
  affected?: string;
  recommendations?: string[];
  primarySourceUrl: string;
  pulsePath: string;
}

export function buildSocAlertMarkdown(payload: SocAlertPayload, origin: string): string {
  const lines = [
    `🚨 *[REDDEx Pulse SOC Alert]* — ${payload.severityLabel}`,
    `*${payload.title}*`,
    "",
    `*Summary:* ${payload.summary}`,
  ];

  if (payload.cves && payload.cves.length > 0) {
    lines.push(`*CVEs:* ${payload.cves.join(", ")}`);
  }
  if (payload.affected) {
    lines.push(`*Affected:* ${payload.affected}`);
  }
  if (payload.recommendations && payload.recommendations.length > 0) {
    lines.push("*Recommended Actions:*");
    for (const rec of payload.recommendations.slice(0, 4)) {
      lines.push(`• ${rec}`);
    }
  }
  lines.push("");
  lines.push(`*Primary Source:* ${payload.primarySourceUrl}`);
  lines.push(`*REDDEx Pulse Briefing:* ${origin}${payload.pulsePath}`);
  return lines.join("\n");
}

export function CopySocAlertButton({ payload }: { payload: SocAlertPayload }) {
  const { pushToast } = useToast();
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");
    const formatted = buildSocAlertMarkdown(payload, origin);
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      pushToast({
        title: "SOC Alert copied (Slack / Markdown)",
        description: "Ready to paste directly into Slack, Teams, or Jira.",
        variant: "success",
      });
      setTimeout(() => setCopied(false), 2200);
    } catch {
      pushToast({
        title: "Clipboard unavailable",
        description: "Please allow clipboard permissions in your browser.",
        variant: "error",
      });
    }
  };

  return (
    <Button size="sm" variant="secondary" onClick={handleCopy}>
      {copied ? (
        <Check className="h-3.5 w-3.5 text-[#B6FF56]" />
      ) : (
        <Terminal className="h-3.5 w-3.5 text-[#B6FF56]" />
      )}
      <span>{copied ? "SOC Alert Copied" : "Copy SOC Alert"}</span>
    </Button>
  );
}
