import Link from "next/link";
import { Shield } from "lucide-react";

export function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#1D2833] bg-[#0E1318]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          {/* Brand Column */}
          <div className="space-y-3 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#B6FF56]/50 bg-[#111820] text-[#B6FF56]">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="font-display text-base font-bold text-[#F4F7F8]">
                REDDEx <span className="text-[#B6FF56]">Pulse</span>
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-[#A6AFBA]">
              The Pulse of the Cyber World. Autonomous, source-validated cybersecurity
              journalism, vulnerability monitoring, and live threat intelligence.
            </p>
            <p className="font-mono text-[11px] text-[#6E7B8A]">
              Every published report links to verifiable primary sources.
            </p>
          </div>

          {/* Coverage */}
          <div>
            <h3 className="font-mono text-xs font-semibold tracking-wider text-[#F4F7F8] uppercase">
              Coverage
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[#A6AFBA]">
              <li>
                <Link href="/news" className="hover:text-[#B6FF56]">
                  All Cyber News
                </Link>
              </li>
              <li>
                <Link href="/breaking" className="hover:text-[#B6FF56]">
                  Breaking Advisories
                </Link>
              </li>
              <li>
                <Link href="/briefings/daily" className="hover:text-[#B6FF56]">
                  Daily Briefing
                </Link>
              </li>
              <li>
                <Link href="/briefings/weekly" className="hover:text-[#B6FF56]">
                  Weekly Briefing
                </Link>
              </li>
              <li>
                <Link href="/search" className="hover:text-[#B6FF56]">
                  Search Archive
                </Link>
              </li>
              <li>
                <a href="/rss.xml" className="hover:text-[#B6FF56]">
                  RSS Feed (XML)
                </a>
              </li>
            </ul>
          </div>

          {/* Intelligence */}
          <div>
            <h3 className="font-mono text-xs font-semibold tracking-wider text-[#F4F7F8] uppercase">
              Intelligence
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[#A6AFBA]">
              <li>
                <Link href="/intelligence" className="hover:text-[#36D9E8]">
                  Threat Intelligence Hub
                </Link>
              </li>
              <li>
                <Link href="/vulnerabilities" className="hover:text-[#36D9E8]">
                  Vulnerability Radar (NVD & KEV)
                </Link>
              </li>
              <li>
                <Link href="/research" className="hover:text-[#36D9E8]">
                  Research & Learning
                </Link>
              </li>
              <li>
                <Link href="/pulse" className="hover:text-[#B6FF56]">
                  Rapid Pulse Deck
                </Link>
              </li>
            </ul>
          </div>

          {/* Trust & Governance */}
          <div>
            <h3 className="font-mono text-xs font-semibold tracking-wider text-[#F4F7F8] uppercase">
              Trust & Standards
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[#A6AFBA]">
              <li>
                <Link href="/about" className="hover:text-[#F4F7F8]">
                  About REDDEx Pulse
                </Link>
              </li>
              <li>
                <Link href="/editorial-policy" className="hover:text-[#F4F7F8]">
                  Editorial & AI Policy
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#F4F7F8]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#F4F7F8]">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#1D2833] pt-6 text-xs text-[#6E7B8A] sm:flex-row sm:items-center">
          <p>© {year} REDDEx Pulse. All rights reserved.</p>
          <p className="font-mono text-[11px]">
            Automated source & anti-hallucination validation · Full primary source attribution
          </p>
        </div>
      </div>
    </footer>
  );
}
