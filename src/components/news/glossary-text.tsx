"use client";

import * as React from "react";

interface GlossaryEntry {
  term: string;
  title: string;
  definition: string;
}

const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: "zero-day",
    title: "Zero-Day Vulnerability",
    definition:
      "A software flaw that attackers exploit before the vendor has released a security patch (zero days of warning).",
  },
  {
    term: "0-day",
    title: "Zero-Day Vulnerability",
    definition:
      "A software flaw exploited before a vendor patch exists.",
  },
  {
    term: "remote code execution",
    title: "Remote Code Execution (RCE)",
    definition:
      "A severe flaw allowing an attacker to run their own commands or malware on a target device over the internet.",
  },
  {
    term: "rce",
    title: "RCE (Remote Code Execution)",
    definition:
      "Allows an attacker to run arbitrary commands on a remote system—one of the highest-impact vulnerability types.",
  },
  {
    term: "man-in-the-middle",
    title: "Man-in-the-Middle (MitM)",
    definition:
      "An attack where someone secretly intercepts or alters communication between two parties without either realizing it.",
  },
  {
    term: "privilege escalation",
    title: "Privilege Escalation",
    definition:
      "Gaining higher permissions (such as administrator or root access) than an account is supposed to have.",
  },
  {
    term: "lateral movement",
    title: "Lateral Movement",
    definition:
      "After breaking into one machine, moving quietly across an internal network to reach servers, backups, or sensitive data.",
  },
  {
    term: "authentication bypass",
    title: "Authentication Bypass",
    definition:
      "A bug that lets an attacker log in or access protected actions without providing a valid password or token.",
  },
  {
    term: "supply chain",
    title: "Supply Chain Attack",
    definition:
      "Compromising a trusted software vendor, installer, or library so malicious code spreads automatically to all its customers.",
  },
  {
    term: "cisa kev",
    title: "CISA KEV Catalog",
    definition:
      "The US cybersecurity agency's official list of vulnerabilities confirmed to be actively exploited by attackers in the wild.",
  },
  {
    term: "ransomware",
    title: "Ransomware",
    definition:
      "Malware that locks or encrypts a victim's files (and often steals them) to demand payment for recovery or silence.",
  },
  {
    term: "phishing",
    title: "Phishing",
    definition:
      "Deceptive emails, messages, or fake login pages designed to trick people into handing over passwords or opening malware.",
  },
  {
    term: "infostealer",
    title: "Infostealer Malware",
    definition:
      "Lightweight malware built to quietly extract saved browser passwords, session cookies, and crypto wallets.",
  },
  {
    term: "backdoor",
    title: "Backdoor",
    definition:
      "Hidden remote access planted on a compromised system so attackers can return even if the original entry bug is fixed.",
  },
  {
    term: "botnet",
    title: "Botnet",
    definition:
      "A large network of hacked computers or routers controlled remotely to launch attacks or send spam.",
  },
  {
    term: "ddos",
    title: "DDoS (Distributed Denial of Service)",
    definition:
      "Flooding a website or server with massive fake traffic from many machines to knock it offline.",
  },
  {
    term: "cvss",
    title: "CVSS (Common Vulnerability Scoring System)",
    definition:
      "An industry 0.0–10.0 severity scale for software flaws (9.0+ is Critical, 7.0–8.9 is High).",
  },
  {
    term: "apt",
    title: "APT (Advanced Persistent Threat)",
    definition:
      "A skilled, well-funded hacking group—often nation-state backed—that conducts long-term stealth espionage or sabotage.",
  },
  {
    term: "rat",
    title: "RAT (Remote Access Trojan)",
    definition:
      "Malware disguised as legitimate software that gives an attacker full hidden remote control over an infected computer.",
  },
  {
    term: "mitre att&ck",
    title: "MITRE ATT&CK",
    definition:
      "A globally standard knowledge base cataloging real-world attacker tactics, techniques, and how defenders detect them.",
  },
  {
    term: "mfa",
    title: "MFA (Multi-Factor Authentication)",
    definition:
      "Requiring a second proof of identity (like an authenticator app or hardware key) in addition to a password.",
  },
  {
    term: "siem",
    title: "SIEM (Security Information & Event Management)",
    definition:
      "Central security software that collects logs across an organization's systems to spot attacks in real time.",
  },
  {
    term: "soc",
    title: "SOC (Security Operations Center)",
    definition:
      "The dedicated team of analysts who monitor, investigate, and respond to cyber threats around the clock.",
  },
  {
    term: "vpn",
    title: "VPN (Virtual Private Network)",
    definition:
      "Encrypted remote-access gateways connecting employees to corporate networks—frequently targeted when unpatched.",
  },
];

// Longest terms first so multi-word phrases win over sub-words
const SORTED_ENTRIES = [...GLOSSARY_ENTRIES].sort(
  (a, b) => b.term.length - a.term.length
);

const LOOKUP = new Map(SORTED_ENTRIES.map((e) => [e.term.toLowerCase(), e]));

const ESCAPED = SORTED_ENTRIES.map((e) =>
  e.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
);
const GLOSSARY_PATTERN = `\\b(${ESCAPED.join("|")})\\b`;

function GlossaryTermPill({
  matchedText,
  entry,
}: {
  matchedText: string;
  entry: GlossaryEntry;
}) {
  const [open, setOpen] = React.useState(false);
  const [align, setAlign] = React.useState<"center" | "left" | "right">("center");
  const btnRef = React.useRef<HTMLButtonElement>(null);

  const openWithAlignment = () => {
    if (btnRef.current && typeof window !== "undefined") {
      const rect = btnRef.current.getBoundingClientRect();
      if (rect.left < 150) setAlign("left");
      else if (window.innerWidth - rect.right < 150) setAlign("right");
      else setAlign("center");
    }
    setOpen(true);
  };

  const alignClass =
    align === "left"
      ? "left-0"
      : align === "right"
      ? "right-0"
      : "left-1/2 -translate-x-1/2";

  return (
    <span
      className="relative inline-block"
      onMouseEnter={openWithAlignment}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        ref={btnRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openWithAlignment())}
        onBlur={() => setOpen(false)}
        aria-expanded={open}
        className="inline border-b border-dotted border-[#36D9E8]/80 font-medium text-[#F4F7F8] transition-colors hover:border-[#B6FF56] hover:text-[#B6FF56] focus:outline-none cursor-help"
      >
        {matchedText}
      </button>

      {open && (
        <span
          role="tooltip"
          className={`absolute bottom-full z-40 mb-2 w-60 max-w-[80vw] rounded-[3px] border border-[#36D9E8]/55 bg-[#0E1318] p-3 text-left shadow-2xl pointer-events-none ${alignClass}`}
        >
          <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#36D9E8]">
            {entry.title}
          </span>
          <span className="mt-1 block text-xs font-normal leading-relaxed text-[#F4F7F8]">
            {entry.definition}
          </span>
        </span>
      )}
    </span>
  );
}

/**
 * Safely annotates the first occurrence of key cybersecurity jargon terms
 * with beginner-friendly plain-English tooltips (pure React nodes, no innerHTML).
 */
export function GlossaryText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const { nodes, matchCount } = React.useMemo(() => {
    const seen = new Set<string>();
    const out: React.ReactNode[] = [];
    let lastIndex = 0;
    let count = 0;

    const regex = new RegExp(GLOSSARY_PATTERN, "gi");
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      const matchedText = match[0];
      const key = matchedText.toLowerCase();
      const entry = LOOKUP.get(key);
      if (!entry || seen.has(key)) continue;

      if (match.index > lastIndex) {
        out.push(text.slice(lastIndex, match.index));
      }
      seen.add(key);
      count++;
      out.push(
        <GlossaryTermPill
          key={`${key}-${match.index}`}
          matchedText={matchedText}
          entry={entry}
        />
      );
      lastIndex = match.index + matchedText.length;
    }

    if (lastIndex < text.length) {
      out.push(text.slice(lastIndex));
    }

    return { nodes: out, matchCount: count };
  }, [text]);

  return (
    <div>
      <div className={className}>{nodes}</div>
      {matchCount > 0 && (
        <p className="mt-3 font-mono text-[10px] text-[#6E7B8A]">
          Tip: Hover or tap the {matchCount} underlined{" "}
          {matchCount === 1 ? "term" : "terms"} above for plain-English definitions.
        </p>
      )}
    </div>
  );
}
