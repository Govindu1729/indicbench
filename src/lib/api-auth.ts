import { createHash, timingSafeEqual } from "crypto";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";

/**
 * Public API key authentication for read endpoints (and future write
 * endpoints). Keys are presented via `Authorization: Bearer *** or
 * `x-api-key`. Only SHA-256 hashes are stored; the plaintext key is shown
 * once at creation.
 *
 * Returns the authenticated key record, or an error response.
 */
export async function authenticateApiKey(
  request: NextRequest
): Promise<
  | { authorized: true; keyId: string; name: string }
  | { authorized: false; status: number; error: string }
> {
  const authHeader = request.headers.get("authorization");
  const headerKey = request.headers.get("x-api-key");

  let provided: string | null = null;
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    provided = authHeader.slice(7).trim();
  } else if (headerKey) {
    provided = headerKey.trim();
  }

  if (!provided) {
    return {
      authorized: false,
      status: 401,
      error: "Missing API key. Provide it via Authorization: Bearer *** x-api-key header.",
    };
  }

  const keyHash = createHash("sha256").update(provided).digest("hex");

  const key = await db.apiKey.findFirst({
    where: { keyHash, revokedAt: null },
    select: { id: true, name: true },
  });

  if (!key) {
    return {
      authorized: false,
      status: 401,
      error: "Invalid or revoked API key.",
    };
  }

  // Touch last-used for observability (best effort)
  db.apiKey
    .update({ where: { id: key.id }, data: { lastUsedAt: new Date() } })
    .catch(() => {});

  return { authorized: true, keyId: key.id, name: key.name };
}

/** Constant-time comparison helper for hex digests. */
export function hashesEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}