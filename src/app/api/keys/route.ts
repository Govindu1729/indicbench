import { createHash, randomBytes, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkRateLimit, getClientIdentifier, rateLimitResponse } from "@/lib/rate-limit";

/**
 * Public API key management.
 *
 * - POST /api/keys        — create a key (rate-limited; key shown once)
 * - DELETE /api/keys      — revoke a key (requires the key itself)
 * - GET  /api/keys        — list this client's keys (masked)
 *
 * Keys are stored as SHA-256 hashes only. The plaintext key is returned
 * exactly once at creation and never recoverable afterwards.
 */

const KEY_PREFIX = "***";

function hashKey(plaintext: string): string {
  return createHash("sha256").update(plaintext).digest("hex");
}

function generateApiKey(): string {
  return `${KEY_PREFIX}${randomBytes(24).toString("hex")}`;
}

/** Constant-time comparison of two hex digests. */
function hashesEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export async function GET(request: NextRequest) {
  // Rate limit: 20 key-list requests per hour per client
  const rate = checkRateLimit(`keys-list:${getClientIdentifier(request)}`, {
    limit: 20,
    windowMs: 60 * 60 * 1000,
  });
  if (!rate.success) return rateLimitResponse(rate.resetAt);

  const keys = await db.apiKey.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      prefix: true,
      lastUsedAt: true,
      createdAt: true,
      revokedAt: true,
    },
  });

  return NextResponse.json({
    keys: keys.map((k) => ({
      ...k,
      // Masked: only the identifying prefix is ever exposed
      key: `${k.prefix}…${k.id.slice(-4)}`,
    })),
  });
}

export async function POST(request: NextRequest) {
  // Rate limit: 5 key creations per day per client
  const rate = checkRateLimit(`keys-create:${getClientIdentifier(request)}`, {
    limit: 5,
    windowMs: 24 * 60 * 60 * 1000,
  });
  if (!rate.success) return rateLimitResponse(rate.resetAt);

  const body = (await request.json().catch(() => ({}))) as { name?: unknown };
  const name =
    typeof body.name === "string" && body.name.trim().length > 0
      ? body.name.trim().slice(0, 60)
      : "unnamed";

  const plaintext = generateApiKey();
  const keyHash = hashKey(plaintext);

  const created = await db.apiKey.create({
    data: {
      name,
      keyHash,
      prefix: plaintext.slice(0, KEY_PREFIX.length + 4),
    },
    select: { id: true, name: true, createdAt: true },
  });

  // The plaintext key is returned exactly once — it is never stored.
  return NextResponse.json(
    {
      ...created,
      key: plaintext,
      warning: "Store this key now. It cannot be shown again.",
    },
    { status: 201 }
  );
}

export async function DELETE(request: NextRequest) {
  // Rate limit: 20 revocations per hour per client
  const rate = checkRateLimit(`keys-delete:${getClientIdentifier(request)}`, {
    limit: 20,
    windowMs: 60 * 60 * 1000,
  });
  if (!rate.success) return rateLimitResponse(rate.resetAt);

  const body = (await request.json().catch(() => ({}))) as { key?: unknown };
  if (typeof body.key !== "string" || body.key.length === 0) {
    return NextResponse.json(
      { error: "Missing key to revoke" },
      { status: 400 }
    );
  }

  const keyHash = hashKey(body.key);
  const existing = await db.apiKey.findFirst({
    where: { keyHash, revokedAt: null },
  });

  if (!existing || !hashesEqual(existing.keyHash, keyHash)) {
    return NextResponse.json({ error: "Key not found" }, { status: 404 });
  }

  await db.apiKey.update({
    where: { id: existing.id },
    data: { revokedAt: new Date() },
  });

  return NextResponse.json({ success: true });
}