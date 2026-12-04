"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Terminal,
  ShieldAlert,
  Cpu,
  Newspaper,
  Zap,
  Radio,
  BookMarked,
  ArrowRight,
  ExternalLink,
} from "lucide-react";

interface PaletteItem {
  id: string;
  label: string;
  sublabel?: string;
  badge?: string;
  href: string;
  external?: boolean;
  group: "NAVIGATION" | "STORIES" | "VULNERABILITIES" | "MITRE ATT&CK";
}

const QUICK_COMMANDS: PaletteItem[] = [
  {
    id: "nav-pulse",
    label: "Rapid Pulse Deck",
    sublabel: "Inshorts-style vertical briefing stack",
    badge: "MODE",
    href: "/pulse",
    group: "NAVIGATION",
  },
  {
    id: "nav-news",
    label: "All Cyber News",
    sublabel: "Verified reports with dual reading modes",
    href: "/news",
    group: "NAVIGATION",
  },
  {
    id: "nav-breaking",
    label: "Breaking Wire",
    sublabel: "Critical zero-days and emergency advisories",
    badge: "LIVE",
    href: "/breaking",
    group: "NAVIGATION",
  },
  {
    id: "nav-vulns",
    label: "Vulnerability Radar",
    sublabel: "CISA KEV & NIST NVD CVE database",
    href: "/vulnerabilities",
    group: "NAVIGATION",
  },
  {
    id: "nav-intel",
    label: "Threat Intelligence Hub",
    sublabel: "MITRE ATT&CK matrix, actors, malware & IOCs",
    href: "/intelligence",
    group: "NAVIGATION",
  },
  {
    id: "nav-daily",
    label: "Daily Cyber Briefing",
    sublabel: "Curated daily executive & SOC digest",
    href: "/briefings/daily",
    group: "NAVIGATION",
  },
  {
    id: "nav-weekly",
    label: "Weekly Cyber Briefing",
    sublabel: "Weekly strategic cybersecurity synthesis",
    href: "/briefings/weekly",
    group: "NAVIGATION",
  },
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;
  return <CommandPaletteDialog onClose={onClose} />;
}

function CommandPaletteDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [results, setResults] = React.useState<PaletteItem[]>([]);
  const [selectedIdx, setSelectedIdx] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    inputRef.current?.focus();
  }, []);

  React.useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}&pageSize=5`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const json = (await res.json()) as {
          stories?: {
            data?: Array<{
              id: string;
              slug: string;
              editorialHeadline: string;
              importanceScore: number;
            }>;
          };
          vulnerabilities?: Array<{
            id: string;
            cveId: string;
            title: string;
            severity: string;
            isKev: boolean;
            sourceUrl: string;
          }>;
          intelligence?: {
            techniques?: Array<{
              id: string;
              mitreId: string;
              name: string;
              tactic: string;
              mitreUrl: string;
            }>;
          };
        };

        const merged: PaletteItem[] = [];
        for (const st of json.stories?.data ?? []) {
          merged.push({
            id: `st-${st.id}`,
            label: st.editorialHeadline,
            sublabel: `IMP ${st.importanceScore}`,
            badge: "STORY",
            href: `/news/${st.slug}`,
            group: "STORIES",
          });
        }
        for (const v of (json.vulnerabilities ?? []).slice(0, 4)) {
          merged.push({
            id: `v-${v.id}`,
            label: v.cveId,
            sublabel: v.title,
            badge: v.isKev ? "CISA KEV" : v.severity,
            href: `/vulnerabilities/${encodeURIComponent(v.cveId)}`,
            group: "VULNERABILITIES",
          });
        }
        for (const t of (json.intelligence?.techniques ?? []).slice(0, 4)) {
          merged.push({
            id: `t-${t.id}`,
            label: `${t.mitreId} — ${t.name}`,
            sublabel: t.tactic,
            badge: "ATT&CK",
            href: t.mitreUrl,
            external: true,
            group: "MITRE ATT&CK",
          });
        }
        setResults(merged);
        setSelectedIdx(0);
      } catch {
        // aborted or network error
      } finally {
        setLoading(false);
      }
    }, 170);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const filteredCommands = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return QUICK_COMMANDS;
    return QUICK_COMMANDS.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        (c.sublabel ?? "").toLowerCase().includes(q)
    );
  }, [query]);

  const items = React.useMemo(
    () => [...results, ...filteredCommands],
    [results, filteredCommands]
  );

  const activate = React.useCallback(
    (item: PaletteItem) => {
      onClose();
      if (item.external) {
        window.open(item.href, "_blank", "noopener,noreferrer");
      } else {
        router.push(item.href);
      }
    },
    [onClose, router]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIdx((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIdx((i) =>
        items.length ? (i - 1 + items.length) % items.length : 0
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = items[selectedIdx];
      if (target) {
        activate(target);
      } else if (query.trim()) {
        onClose();
        router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      }
    }
  };

  const iconFor = (group: PaletteItem["group"], id: string) => {
    if (id === "nav-pulse") return <Zap className="h-3.5 w-3.5 text-[#B6FF56]" />;
    if (id === "nav-breaking") return <Radio className="h-3.5 w-3.5 text-[#FF555D]" />;
    if (id === "nav-daily") return <BookMarked className="h-3.5 w-3.5 text-[#36D9E8]" />;
    switch (group) {
      case "STORIES":
        return <Newspaper className="h-3.5 w-3.5 text-[#B6FF56]" />;
      case "VULNERABILITIES":
        return <ShieldAlert className="h-3.5 w-3.5 text-[#FF555D]" />;
      case "MITRE ATT&CK":
        return <Cpu className="h-3.5 w-3.5 text-[#36D9E8]" />;
      default:
        return <Terminal className="h-3.5 w-3.5 text-[#A6AFBA]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#080B0D]/80 px-4 pt-[12vh] backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Cyber intelligence command palette"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-[3px] border border-[#2A3948] bg-[#0E1318] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Terminal Input */}
        <div className="flex items-center gap-3 border-b border-[#1D2833] bg-[#111820] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-[#B6FF56]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              const next = e.target.value;
              setQuery(next);
              if (next.trim().length < 2) {
                setResults([]);
                setLoading(false);
                setSelectedIdx(0);
              }
            }}
            placeholder="Search stories, CVE-2026-..., MITRE T1190, or jump to a desk..."
            aria-label="Command palette search"
            className="flex-1 bg-transparent font-mono text-sm text-[#F4F7F8] placeholder:text-[#6E7B8A] focus:outline-none"
          />
          {loading && (
            <span className="font-mono text-[10px] text-[#36D9E8]">SCANNING…</span>
          )}
          <kbd className="rounded-[2px] border border-[#2A3948] bg-[#080B0D] px-1.5 py-0.5 font-mono text-[10px] text-[#6E7B8A]">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[58vh] overflow-y-auto p-2">
          {items.length === 0 ? (
            <div className="px-4 py-8 text-center font-mono text-xs text-[#6E7B8A]">
              No matches found. Press Enter to run a full archive search for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <ul role="listbox" className="space-y-0.5">
              {items.map((item, idx) => {
                const selected = idx === selectedIdx;
                return (
                  <li key={item.id} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => activate(item)}
                      className={`flex w-full items-center justify-between gap-3 rounded-[2px] px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        selected
                          ? "bg-[#17212A] text-[#F4F7F8]"
                          : "text-[#A6AFBA] hover:bg-[#111820]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="shrink-0">
                          {iconFor(item.group, item.id)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#F4F7F8]">
                            {item.label}
                          </p>
                          {item.sublabel && (
                            <p className="truncate font-mono text-[11px] text-[#6E7B8A]">
                              {item.sublabel}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {item.badge && (
                          <span className="rounded-[2px] border border-[#243240] bg-[#080B0D] px-1.5 py-0.5 font-mono text-[10px] text-[#36D9E8]">
                            {item.badge}
                          </span>
                        )}
                        {item.external ? (
                          <ExternalLink className="h-3.5 w-3.5 text-[#6E7B8A]" />
                        ) : (
                          <ArrowRight className="h-3.5 w-3.5 text-[#6E7B8A]" />
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer hints */}
        <div className="flex items-center justify-between border-t border-[#1D2833] bg-[#0B1015] px-4 py-2 font-mono text-[10px] text-[#6E7B8A]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>ESC Dismiss</span>
          </div>
          <span className="text-[#B6FF56]">REDDEx TERMINAL</span>
        </div>
      </div>
    </div>
  );
}
