import { NextResponse } from "next/server";

/**
 * Performance trends endpoint.
 *
 * Honest data policy: trends are computed from real evaluation results
 * grouped by month. If there are fewer than 2 distinct evaluation months
 * in the database, this endpoint reports that explicitly rather than
 * returning synthetic history. (The previous version served hardcoded
 * fake curves, which was removed in the 2026-12-09 audit.)
 */

export interface TrendsResponse {
  status: "available" | "insufficient-data";
  message?: string;
  timepoints: string[];
  models: { name: string; slug: string; color: string; scores: (number | null)[] }[];
}

const MONTH_COLORS = [
  "#f59e0b",
  "#10b981",
  "#60a5fa",
  "#a78bfa",
  "#f97316",
];

export async function GET(): Promise<NextResponse<TrendsResponse>> {
  // Lazy import so this route doesn't hard-fail at build time when the
  // DB is unreachable; the error is handled inside the try block.
  try {
    const { db } = await import("@/lib/db");

    const results = await db.evaluationResult.findMany({
      select: {
        score: true,
        evaluatedAt: true,
        model: { select: { name: true, slug: true } },
      },
      orderBy: { evaluatedAt: "asc" },
    });

    if (results.length === 0) {
      return NextResponse.json<TrendsResponse>({
        status: "insufficient-data",
        message:
          "No evaluation data recorded yet. Trend curves appear once results are stored over multiple months.",
        timepoints: [],
        models: [],
      });
    }

    // Build month buckets (YYYY-MM)
    const monthKey = (d: Date) =>
      `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;

    const months = Array.from(
      new Set(results.map((r) => monthKey(r.evaluatedAt)))
    ).sort();

    if (months.length < 2) {
      return NextResponse.json<TrendsResponse>({
        status: "insufficient-data",
        message:
          "Evaluation history spans less than two months. Trend curves will appear once results are recorded across multiple months.",
        timepoints: [],
        models: [],
      });
    }

    // Top 5 models by average score (most recent window)
    const modelTotals = new Map<
      string,
      { name: string; slug: string; total: number; count: number }
    >();
    for (const r of results) {
      const entry = modelTotals.get(r.model.slug) ?? {
        name: r.model.name,
        slug: r.model.slug,
        total: 0,
        count: 0,
      };
      entry.total += r.score;
      entry.count += 1;
      modelTotals.set(r.model.slug, entry);
    }

    const topModels = [...modelTotals.values()]
      .sort((a, b) => b.total / b.count - a.total / a.count)
      .slice(0, 5);

    // Per-month average per top model (null when a model has no results
    // in a given month, so charts show gaps instead of fake zeros)
    const models = topModels.map((m, i) => {
      const scores: (number | null)[] = months.map((month) => {
        const monthResults = results.filter(
          (r) => r.model.slug === m.slug && monthKey(r.evaluatedAt) === month
        );
        if (monthResults.length === 0) return null;
        return (
          Math.round(
            (monthResults.reduce((s, r) => s + r.score, 0) /
              monthResults.length) *
              10
          ) / 10
        );
      });
      return {
        name: m.name,
        slug: m.slug,
        color: MONTH_COLORS[i % MONTH_COLORS.length],
        scores,
      };
    });

    return NextResponse.json<TrendsResponse>({
      status: "available",
      timepoints: months,
      models,
    });
  } catch (error) {
    console.error("Trends API error:", error);
    return NextResponse.json<TrendsResponse>(
      {
        status: "insufficient-data",
        message: "Trends are temporarily unavailable (database unreachable).",
        timepoints: [],
        models: [],
      },
      { status: 503 }
    );
  }
}