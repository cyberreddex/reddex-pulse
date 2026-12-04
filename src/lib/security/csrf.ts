import { getEnv } from "@/lib/config/env";

/**
 * Validates Origin/Referer for mutating requests to mitigate CSRF
 * alongside SameSite=Lax HttpOnly session cookies.
 */
export function verifyCsrfOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host = request.headers.get("host");

  // Non-browser API test clients without Origin/Referer are permitted only when
  // no browser cross-site headers are sent; browsers always send Origin on POST/PATCH/DELETE.
  if (!origin && !referer) {
    return true;
  }

  const allowedOrigins = new Set<string>();
  try {
    allowedOrigins.add(new URL(getEnv().NEXT_PUBLIC_SITE_URL).origin);
  } catch {
    // ignore
  }
  if (host) {
    allowedOrigins.add(`http://${host}`);
    allowedOrigins.add(`https://${host}`);
  }

  if (origin) {
    return allowedOrigins.has(origin);
  }
  if (referer) {
    try {
      return allowedOrigins.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }
  return false;
}
