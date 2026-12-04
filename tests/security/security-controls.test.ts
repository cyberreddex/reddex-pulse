import { describe, expect, it } from "vitest";
import {
  decryptSecret,
  encryptSecret,
  generateTotpCode,
  generateTotpSecret,
  hashPassword,
  verifyPassword,
  verifyTotpCode,
} from "@/lib/auth/crypto";
import {
  SsrfBlockedError,
  isPrivateOrReservedIp,
  validateSafeExternalUrl,
} from "@/lib/security/ssrf";
import { checkRateLimit, resetRateLimits } from "@/lib/security/rate-limit";
import { verifyCsrfOrigin } from "@/lib/security/csrf";

describe("Authentication Crypto & TOTP MFA", () => {
  it("hashes passwords with scrypt and verifies cleanly", () => {
    const hash = hashPassword("StrongCyberPass!2026");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(verifyPassword("StrongCyberPass!2026", hash)).toBe(true);
    expect(verifyPassword("WrongPassword!2026", hash)).toBe(false);
  });

  it("encrypts and decrypts MFA secrets using AES-256-GCM", () => {
    const secret = generateTotpSecret();
    const encrypted = encryptSecret(secret);
    expect(encrypted).not.toContain(secret);
    expect(decryptSecret(encrypted)).toBe(secret);
  });

  it("generates and validates RFC 6238 6-digit TOTP codes", () => {
    const secret = generateTotpSecret();
    const now = 1_750_000_000_000;
    const code = generateTotpCode(secret, now);
    expect(code).toMatch(/^\d{6}$/);
    expect(verifyTotpCode(secret, code, now)).toBe(true);
    expect(verifyTotpCode(secret, code, now + 29_000)).toBe(true);
    expect(verifyTotpCode(secret, "000000", now)).toBe(code === "000000");
    expect(verifyTotpCode(secret, "abc123", now)).toBe(false);
  });
});

describe("SSRF Protection Controls", () => {
  it("identifies private, loopback, link-local, and cloud metadata IPs", () => {
    expect(isPrivateOrReservedIp("127.0.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("169.254.169.254")).toBe(true);
    expect(isPrivateOrReservedIp("10.0.0.5")).toBe(true);
    expect(isPrivateOrReservedIp("172.16.0.10")).toBe(true);
    expect(isPrivateOrReservedIp("192.168.1.1")).toBe(true);
    expect(isPrivateOrReservedIp("::1")).toBe(true);
    expect(isPrivateOrReservedIp("fe80::1")).toBe(true);
    expect(isPrivateOrReservedIp("fc00::1234")).toBe(true);
    expect(isPrivateOrReservedIp("::ffff:127.0.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("1.1.1.1")).toBe(false);
    expect(isPrivateOrReservedIp("8.8.8.8")).toBe(false);
  });

  it("blocks unsafe protocols, internal hostnames, metadata endpoints, and embedded credentials", async () => {
    const badUrls = [
      "http://example.com/feed.xml",
      "file:///etc/passwd",
      "https://localhost/admin",
      "https://127.0.0.1/secret",
      "https://169.254.169.254/latest/meta-data/",
      "https://10.0.0.1/internal",
      "https://metadata.google.internal/computeMetadata/v1/",
      "https://user:pass@example.com/feed.xml",
      "https://[::1]/feed.xml",
    ];

    for (const url of badUrls) {
      await expect(validateSafeExternalUrl(url)).rejects.toBeInstanceOf(
        SsrfBlockedError
      );
    }
  });
});

describe("Rate Limiting & CSRF Origin Guard", () => {
  it("enforces sliding-window rate limits and computes Retry-After", () => {
    resetRateLimits();
    const t0 = 1_000_000;
    const cfg = { windowMs: 60_000, maxRequests: 2 };

    expect(checkRateLimit("test:ip", cfg, t0).allowed).toBe(true);
    expect(checkRateLimit("test:ip", cfg, t0 + 1000).allowed).toBe(true);
    const blocked = checkRateLimit("test:ip", cfg, t0 + 2000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Allowed again after window expires
    expect(checkRateLimit("test:ip", cfg, t0 + 61_000).allowed).toBe(true);
  });

  it("blocks cross-origin state-changing requests while permitting same-origin", () => {
    const badReq = new Request("http://localhost:3000/api/admin/stories", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "https://evil-attacker.example",
      },
    });
    expect(verifyCsrfOrigin(badReq)).toBe(false);

    const goodReq = new Request("http://localhost:3000/api/admin/stories", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
      },
    });
    expect(verifyCsrfOrigin(goodReq)).toBe(true);
  });
});
