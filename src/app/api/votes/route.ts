import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { db } from "@/lib/db";
import {
  checkRateLimit,
  getClientIdentifier,
  rateLimitResponse,
} from "@/lib/rate-limit";

/**
 * Cast a head-to-head vote between two models (Model Battle).
 *
 * Votes feed the community Elo ranking (see /api/elo). One vote per
 * (IP-hash, winner, loser) pair per day; the raw IP is never stored.
 */

interface VoteBody {
  winnerId?: unknown;
  loserId?: unknown;
}

function dayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function POST(request: NextRequest) {
  try {
    // Rate limit: 30 votes per hour per client
    const rate = checkRateLimit(`votes:${getClientIdentifier(request)}`, {
      limit: 30,
      windowMs: 60 * 60 * 1000,
    });
    if (!rate.success) return rateLimitResponse(rate.resetAt);

    const body = (await request.json()) as VoteBody;

    const winnerId = typeof body.winnerId === "string" ? body.winnerId : "";
    const loserId = typeof body.loserId === "string" ? body.loserId : "";

    if (!winnerId || !loserId) {
      return NextResponse.json(
        { error: "Missing required fields: winnerId and loserId" },
        { status: 400 }
      );
    }
    if (winnerId === loserId) {
      return NextResponse.json(
        { error: "Cannot vote for a model against itself" },
        { status: 400 }
      );
    }

    // Verify both models exist
    const [winner, loser] = await Promise.all([
      db.aIModel.findUnique({ where: { id: winnerId }, select: { id: true } }),
      db.aIModel.findUnique({ where: { id: loserId }, select: { id: true } }),
    ]);

    if (!winner || !loser) {
      return NextResponse.json(
        { error: "One or both models not found" },
        { status: 404 }
      );
    }

    // Deduplicate: one vote per IP-hash per pair per day
    const ip = getClientIdentifier(request);
    const voterHash = createHash("sha256")
      .update(`${ip}:${dayKey()}`)
      .digest("hex");

    const existing = await db.modelVote.findFirst({
      where: { voterHash, winnerId, loserId },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { error: "You have already voted in this matchup today" },
        { status: 409 }
      );
    }

    await db.modelVote.create({
      data: { winnerId, loserId, voterHash },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Vote API error:", error);
    return NextResponse.json(
      { error: "Failed to record vote" },
      { status: 500 }
    );
  }
}