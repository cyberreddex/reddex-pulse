import dns from "node:dns/promises";
import net from "node:net";

export class SsrfBlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SsrfBlockedError";
  }
}

function ipv4ToInt(ip: string): number {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => Number.isNaN(p) || p < 0 || p > 255)) {
    return -1;
  }
  return (
    ((parts[0]! << 24) >>> 0) +
    ((parts[1]! << 16) >>> 0) +
    ((parts[2]! << 8) >>> 0) +
    (parts[3]! >>> 0)
  );
}

function inIpv4Cidr(ip: string, cidrBase: string, prefixLen: number): boolean {
  const ipNum = ipv4ToInt(ip);
  const baseNum = ipv4ToInt(cidrBase);
  if (ipNum < 0 || baseNum < 0) return true;
  const mask = prefixLen === 0 ? 0 : (~0 << (32 - prefixLen)) >>> 0;
  return (ipNum & mask) === (baseNum & mask);
}

const BLOCKED_IPV4_CIDRS: Array<[string, number]> = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10], // Carrier-grade NAT
  ["127.0.0.0", 8], // Loopback
  ["169.254.0.0", 16], // Link-local & AWS/GCP/Azure metadata
  ["172.16.0.0", 12], // Private RFC1918
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16], // Private RFC1918
  ["198.18.0.0", 15],
  ["224.0.0.0", 4], // Multicast
  ["240.0.0.0", 4], // Reserved
];

export function isPrivateOrReservedIp(ip: string): boolean {
  const trimmed = ip.trim().toLowerCase();
  if (net.isIPv4(trimmed)) {
    return BLOCKED_IPV4_CIDRS.some(([base, prefix]) =>
      inIpv4Cidr(trimmed, base, prefix)
    );
  }
  if (net.isIPv6(trimmed)) {
    // Handle IPv4-mapped IPv6 ::ffff:a.b.c.d
    if (trimmed.startsWith("::ffff:")) {
      const mapped = trimmed.slice("::ffff:".length);
      if (net.isIPv4(mapped)) return isPrivateOrReservedIp(mapped);
    }
    if (trimmed === "::1" || trimmed === "::") return true;
    if (trimmed.startsWith("fc") || trimmed.startsWith("fd")) return true; // Unique local fc00::/7
    if (
      trimmed.startsWith("fe8") ||
      trimmed.startsWith("fe9") ||
      trimmed.startsWith("fea") ||
      trimmed.startsWith("feb")
    ) {
      return true; // Link-local fe80::/10
    }
    if (trimmed.startsWith("ff")) return true; // Multicast
    return false;
  }
  return true;
}

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata",
  "instance-data",
]);

export async function validateSafeExternalUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new SsrfBlockedError(`Malformed URL: ${rawUrl}`);
  }

  if (parsed.protocol !== "https:") {
    throw new SsrfBlockedError(
      `Disallowed protocol "${parsed.protocol}". Only HTTPS is permitted.`
    );
  }

  if (parsed.username || parsed.password) {
    throw new SsrfBlockedError("Credentials embedded in external URLs are forbidden.");
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".localhost")
  ) {
    throw new SsrfBlockedError(`Blocked internal hostname: ${hostname}`);
  }

  // If literal IP, validate directly
  const bareHost = hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(bareHost)) {
    if (isPrivateOrReservedIp(bareHost)) {
      throw new SsrfBlockedError(`Blocked private or reserved IP address: ${bareHost}`);
    }
    return parsed;
  }

  // Resolve all DNS records and ensure EVERY address is public
  const records = await dns.lookup(bareHost, { all: true });
  if (records.length === 0) {
    throw new SsrfBlockedError(`DNS resolution returned no addresses for ${bareHost}`);
  }
  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new SsrfBlockedError(
        `DNS resolved ${bareHost} to blocked private/reserved IP ${record.address}`
      );
    }
  }

  return parsed;
}

export interface SafeFetchOptions {
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  headers?: Record<string, string>;
}

export interface SafeFetchResult {
  status: number;
  finalUrl: string;
  contentType: string;
  body: string;
}

export async function safeExternalFetch(
  initialUrl: string,
  options: SafeFetchOptions = {}
): Promise<SafeFetchResult> {
  const timeoutMs = options.timeoutMs ?? 12_000;
  const maxBytes = options.maxBytes ?? 2 * 1024 * 1024; // 2 MB default
  const maxRedirects = options.maxRedirects ?? 3;

  let currentUrl = initialUrl;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const validated = await validateSafeExternalUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
      const response = await fetch(validated.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": `REDDExPulseBot/1.0 (+${siteUrl}/editorial-policy)`,
          Accept: "application/rss+xml, application/atom+xml, application/xml, application/json, text/xml;q=0.9",
          ...options.headers,
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location) {
          throw new SsrfBlockedError(`Redirect status ${response.status} missing Location header`);
        }
        if (hop === maxRedirects) {
          throw new SsrfBlockedError(`Exceeded maximum redirect hops (${maxRedirects})`);
        }
        currentUrl = new URL(location, validated).toString();
        continue;
      }

      const contentLength = response.headers.get("content-length");
      if (contentLength && Number(contentLength) > maxBytes) {
        throw new Error(`Response exceeds maximum allowed size (${maxBytes} bytes)`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        return {
          status: response.status,
          finalUrl: validated.toString(),
          contentType: response.headers.get("content-type") ?? "",
          body: "",
        };
      }

      const chunks: Uint8Array[] = [];
      let totalBytes = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.byteLength;
          if (totalBytes > maxBytes) {
            await reader.cancel();
            throw new Error(`Stream exceeded maximum allowed size (${maxBytes} bytes)`);
          }
          chunks.push(value);
        }
      }

      const decoder = new TextDecoder("utf-8");
      const combined = new Uint8Array(totalBytes);
      let offset = 0;
      for (const chunk of chunks) {
        combined.set(chunk, offset);
        offset += chunk.byteLength;
      }

      return {
        status: response.status,
        finalUrl: validated.toString(),
        contentType: response.headers.get("content-type") ?? "",
        body: decoder.decode(combined),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new SsrfBlockedError("Failed to resolve redirect chain safely");
}
