"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Search, Shield, User, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { CommandPalette } from "./command-palette";

const NAV_ITEMS: Array<{
  href: string;
  label: string;
  highlight?: boolean;
  matchPrefix?: string;
}> = [
  { href: "/news", label: "All News" },
  { href: "/pulse", label: "Pulse Deck", highlight: true },
  { href: "/breaking", label: "Breaking" },
  { href: "/intelligence", label: "Threat Intel" },
  { href: "/vulnerabilities", label: "Vuln Radar" },
  { href: "/briefings/daily", label: "Briefings", matchPrefix: "/briefings" },
  { href: "/research", label: "Research" },
];

export function PublicHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [paletteOpen, setPaletteOpen] = React.useState(false);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#1D2833] bg-[#080B0D]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link
            href="/"
            className="group flex items-center gap-2.5 focus-visible:outline-none"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#B6FF56]/50 bg-[#111820] text-[#B6FF56] transition-colors group-hover:bg-[#B6FF56] group-hover:text-[#080B0D]">
              <Shield className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="flex flex-col leading-none">
              <span className="font-display text-base font-bold tracking-tight text-[#F4F7F8]">
                REDDEx <span className="text-[#B6FF56]">Pulse</span>
              </span>
              <span className="mt-0.5 font-mono text-[10px] tracking-wider text-[#A6AFBA]">
                CYBER INTELLIGENCE WIRE
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav
            aria-label="Primary navigation"
            className="hidden xl:flex items-center gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const prefix = item.matchPrefix ?? item.href;
              const active =
                pathname === item.href ||
                (prefix !== "/" && pathname.startsWith(prefix));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-[#17212A] text-[#B6FF56]"
                      : item.highlight
                      ? "text-[#B6FF56]/90 hover:bg-[#111820] hover:text-[#B6FF56]"
                      : "text-[#A6AFBA] hover:bg-[#111820] hover:text-[#F4F7F8]"
                  )}
                >
                  {item.highlight && (
                    <Zap className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command palette search"
              className="flex h-9 items-center gap-2 rounded-[3px] border border-[#243240] bg-[#0E1318] px-3 text-xs text-[#A6AFBA] transition-colors hover:border-[#B6FF56]/50 hover:text-[#F4F7F8] cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-[#B6FF56]" />
              <span className="hidden md:inline font-mono text-[11px]">
                Search / CVEs…
              </span>
              <kbd className="hidden sm:inline rounded-[2px] border border-[#2A3948] bg-[#080B0D] px-1.5 py-0.5 font-mono text-[10px] text-[#6E7B8A]">
                ⌘K
              </kbd>
            </button>

            <Link
              href="/account"
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-[3px] border border-[#1D2833] bg-[#0E1318] px-3 text-xs font-medium text-[#A6AFBA] transition-colors hover:border-[#2A3948] hover:text-[#F4F7F8]"
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Account</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="flex h-9 w-9 items-center justify-center rounded-[3px] border border-[#1D2833] bg-[#0E1318] text-[#F4F7F8] xl:hidden cursor-pointer"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <div className="border-t border-[#1D2833] bg-[#0E1318] xl:hidden">
            <nav
              aria-label="Mobile navigation"
              className="mx-auto max-w-7xl space-y-1 px-4 py-4"
            >
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "block rounded-[3px] px-3 py-2 text-sm font-medium",
                      active
                        ? "bg-[#17212A] text-[#B6FF56]"
                        : "text-[#A6AFBA] hover:bg-[#111820] hover:text-[#F4F7F8]"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <div className="mt-3 border-t border-[#1D2833] pt-3">
                <Link
                  href="/account"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-9 items-center justify-center rounded-[3px] border border-[#2A3948] bg-[#111820] text-xs font-medium text-[#F4F7F8]"
                >
                  Reader Account
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}
