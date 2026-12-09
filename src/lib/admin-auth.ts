import { NextRequest } from "next/server";

/**
 * Admin authentication for maintenance endpoints (BenchLM sync/import).
 *
 * Policy:
 * - If ADMIN_API_TOKEN is set, requests must present it via
 *   `Authorization: Bearer <token>` or `x-admin-token` header.
 * - If ADMIN_API_TOKEN is NOT set, the endpoints are open in development
 *   but rejected with 503 in production (fail closed).
 */
export function checkAdminAuth(
  request: NextRequest
): { authorized: true } | { authorized: false; status: number; error: string } {
  const adminToken = process.env.ADMIN_API_TOKEN;

  if (!adminToken) {
    if (process.env.NODE_ENV === "production") {
      return {
        authorized: false,
        status: 503,
        error: "Admin endpoints are not configured. Set ADMIN_API_TOKEN.",
      };
    }
    return { authorized: true };
  }

  const authHeader = request.headers.get("authorization");
  const headerToken = request.headers.get("x-admin-token");

  let provided: string | null = null;
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    provided = authHeader.slice(7).trim();
  } else if (headerToken) {
    provided = headerToken.trim();
  }

  if (provided && provided === adminToken) {
    return { authorized: true };
  }

  return {
    authorized: false,
    status: 401,
    error: "Unauthorized. Provide a valid admin token.",
  };
}

/** Standard JSON error response for rejected admin requests. */
export function adminAuthResponse(status: number, error: string): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}