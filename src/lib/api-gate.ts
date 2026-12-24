import { NextRequest } from "next/server";
import { checkRateLimit, getClientIdentifier, rateLimitResponse } from "@/lib/rate-limit";
import { authenticateApiKey } from "@/lib/api-auth";

/**
 * Optional API-key tier for public read endpoints.
 *
 * Endpoints stay open to anonymous clients (the website depends on them),
 * but a request presenting a valid API key gets a higher rate-limit tier
 * and is attributed to that key. Invalid keys are rejected with 401 so
 * clients don't silently fall back to the anonymous tier.
 */
export interface RateTierResult {
  allowed: boolean;
  response?: Response;
  authenticated: boolean;
  keyName?: string;
}

export async function checkReadRateLimit(
  request: NextRequest,
  route: string
): Promise<RateTierResult> {
  // Detect whether a key was presented (valid or not)
  const authHeader = request.headers.get("authorization");
  const headerKey = request.headers.get("x-api-key");
  const presentedKey =
    (authHeader && authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : null) ?? headerKey?.trim() ?? null;

  if (presentedKey) {
    const auth = await authenticateApiKey(request);
    if (!auth.authorized) {
      return {
        allowed: false,
        response: new Response(
          JSON.stringify({ error: auth.error }),
          { status: auth.status, headers: { "Content-Type": "application/json" } }
        ),
        authenticated: false,
      };
    }
    // Authenticated tier: 300 requests / 10 minutes per key
    const rate = checkRateLimit(`read:${route}:key:${auth.keyId}`, {
      limit: 300,
      windowMs: 10 * 60 * 1000,
    });
    if (!rate.success) {
      return {
        allowed: false,
        response: rateLimitResponse(rate.resetAt),
        authenticated: true,
        keyName: auth.name,
      };
    }
    return { allowed: true, authenticated: true, keyName: auth.name };
  }

  // Anonymous tier: 60 requests / 10 minutes per client IP
  const rate = checkRateLimit(`read:${route}:anon:${getClientIdentifier(request)}`, {
    limit: 60,
    windowMs: 10 * 60 * 1000,
  });
  if (!rate.success) {
    return { allowed: false, response: rateLimitResponse(rate.resetAt), authenticated: false };
  }
  return { allowed: true, authenticated: false };
}