import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { computeElo } from "@/lib/elo";

/**
 * Community Elo rankings (LMSys Chatbot Arena style).
 *
 * Computed from all head-to-head votes in ModelVote. When there are no
 * votes yet, returns an explicit empty state rather than synthetic data.
 */

export interface EloEntry {
  rank: number;
  modelId: string;
  name: string;
  slug: string;
  provider: string;
  rating: number;
  wins: number;
  losses: number;
}

export interface EloResponse {
  status: "available" | "no-votes";
  message?: string;
  totalVotes: number;
  models: EloEntry[];
}

export async function GET(): Promise<NextResponse<EloResponse>> {
  try {
    const [votes, models] = await Promise.all([
      db.modelVote.findMany({
        select: { winnerId: true, loserId: true, createdAt: true },
      }),
      db.aIModel.findMany({
        select: { id: true, name: true, slug: true, provider: true },
      }),
    ]);

    if (votes.length === 0) {
      return NextResponse.json<EloResponse>({
        status: "no-votes",
        message:
          "No community votes yet. Cast votes in Model Battle to build the Elo ranking.",
        totalVotes: 0,
        models: [],
      });
    }

    const ratings = computeElo(votes);

    const modelById = new Map(models.map((m) => [m.id, m]));

    const entries: EloEntry[] = [...ratings.entries()]
      .filter(([id]) => modelById.has(id))
      .map(([id, r]) => ({
        rank: 0,
        modelId: id,
        name: modelById.get(id)!.name,
        slug: modelById.get(id)!.slug,
        provider: modelById.get(id)!.provider,
        rating: r.rating,
        wins: r.wins,
        losses: r.losses,
      }))
      .sort((a, b) => b.rating - a.rating)
      .map((entry, index) => ({ ...entry, rank: index + 1 }));

    return NextResponse.json<EloResponse>({
      status: "available",
      totalVotes: votes.length,
      models: entries,
    });
  } catch (error) {
    console.error("Elo API error:", error);
    return NextResponse.json<EloResponse>(
      { status: "no-votes", message: "Rankings temporarily unavailable.", totalVotes: 0, models: [] },
      { status: 503 }
    );
  }
}