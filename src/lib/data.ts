/**
 * Shared server-side data layer.
 *
 * Both the API routes and the server-rendered homepage use these functions,
 * so response shapes stay identical everywhere. All functions are async and
 * throw on DB failure — callers decide how to degrade (API routes return 500,
 * the homepage falls back to empty state).
 */

import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";

/* ===== Pagination helpers ===== */

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginationParams {
  page: number;
  limit: number;
}

/**
 * Parse page/limit query params with safe bounds.
 * Defaults are generous enough that existing UI consumers see all current
 * data unchanged; pagination kicks in as the dataset grows.
 */
export function parsePagination(
  searchParams: URLSearchParams,
  defaults: { limit: number; maxLimit: number } = { limit: 200, maxLimit: 500 }
): PaginationParams {
  const rawPage = parseInt(searchParams.get("page") ?? "1", 10);
  const rawLimit = parseInt(searchParams.get("limit") ?? String(defaults.limit), 10);

  const page = Number.isFinite(rawPage) ? Math.max(1, rawPage) : 1;
  const limit = Number.isFinite(rawLimit)
    ? Math.min(defaults.maxLimit, Math.max(1, rawLimit))
    : defaults.limit;

  return { page, limit };
}

export function buildPaginationMeta(
  params: PaginationParams,
  total: number
): PaginationMeta {
  return {
    page: params.page,
    limit: params.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / params.limit)),
  };
}

/* ===== Stats ===== */

export async function getStats() {
  const [totalBenchmarks, totalModels, totalEvaluations, categories] =
    await Promise.all([
      db.benchmark.count(),
      db.aIModel.count(),
      db.evaluationResult.count(),
      db.benchmarkCategory.findMany({
        include: { benchmarks: true },
        orderBy: { order: "asc" },
      }),
    ]);

  const benchmarks = await db.benchmark.findMany({
    select: { numQuestions: true },
  });
  const totalQuestions = benchmarks.reduce((sum, b) => sum + b.numQuestions, 0);

  const results = await db.evaluationResult.findMany({
    include: {
      model: true,
      benchmark: { include: { category: true } },
    },
  });

  // Highest scoring model overall
  const modelScoreMap = new Map<
    string,
    { name: string; slug: string; provider: string; totalScore: number; count: number }
  >();

  for (const result of results) {
    const existing = modelScoreMap.get(result.modelId);
    if (existing) {
      existing.totalScore += result.score;
      existing.count += 1;
    } else {
      modelScoreMap.set(result.modelId, {
        name: result.model.name,
        slug: result.model.slug,
        provider: result.model.provider,
        totalScore: result.score,
        count: 1,
      });
    }
  }

  let highestScoringModel: {
    name: string;
    slug: string;
    provider: string;
    overallScore: number;
  } | null = null;

  for (const [, data] of modelScoreMap) {
    const avgScore = data.totalScore / data.count;
    if (!highestScoringModel || avgScore > highestScoringModel.overallScore) {
      highestScoringModel = {
        name: data.name,
        slug: data.slug,
        provider: data.provider,
        overallScore: Math.round(avgScore * 100) / 100,
      };
    }
  }

  // Categories with their top model
  const categoriesWithTopModel = categories.map((category) => {
    const categoryBenchmarkIds = new Set(
      category.benchmarks.map((b) => b.id)
    );
    const categoryResults = results.filter((r) =>
      categoryBenchmarkIds.has(r.benchmarkId)
    );

    const catModelScores = new Map<
      string,
      { name: string; slug: string; provider: string; totalScore: number; count: number }
    >();

    for (const result of categoryResults) {
      const existing = catModelScores.get(result.modelId);
      if (existing) {
        existing.totalScore += result.score;
        existing.count += 1;
      } else {
        catModelScores.set(result.modelId, {
          name: result.model.name,
          slug: result.model.slug,
          provider: result.model.provider,
          totalScore: result.score,
          count: 1,
        });
      }
    }

    let topModel: {
      name: string;
      slug: string;
      provider: string;
      score: number;
    } | null = null;

    for (const [, data] of catModelScores) {
      const avgScore = data.totalScore / data.count;
      if (!topModel || avgScore > topModel.score) {
        topModel = {
          name: data.name,
          slug: data.slug,
          provider: data.provider,
          score: Math.round(avgScore * 100) / 100,
        };
      }
    }

    return {
      id: category.id,
      slug: category.slug,
      name: category.name,
      icon: category.icon,
      color: category.color,
      numBenchmarks: category.benchmarks.length,
      topModel,
    };
  });

  return {
    totals: {
      benchmarks: totalBenchmarks,
      models: totalModels,
      evaluations: totalEvaluations,
      questions: totalQuestions,
    },
    highestScoringModel,
    categories: categoriesWithTopModel,
  };
}

/* ===== Leaderboard ===== */

export async function getLeaderboard(options?: {
  category?: string;
  pagination?: PaginationParams;
}) {
  const pagination = options?.pagination ?? { page: 1, limit: 200 };

  const categories = await db.benchmarkCategory.findMany({
    include: { benchmarks: { orderBy: { name: "asc" } } },
    orderBy: { order: "asc" },
  });

  const models = await db.aIModel.findMany({ orderBy: { name: "asc" } });

  // Results are needed in full for correct ranking math; pagination applies
  // to the `results` payload returned to clients.
  const results = await db.evaluationResult.findMany({
    include: {
      model: true,
      benchmark: { include: { category: true } },
    },
  });

  let filteredResults = results;
  let filteredCategories = categories;

  const categoryFilter = options?.category;
  if (categoryFilter) {
    const targetCategory = categories.find(
      (c) =>
        c.slug === categoryFilter ||
        c.name.toLowerCase() === categoryFilter.toLowerCase()
    );
    if (targetCategory) {
      filteredCategories = [targetCategory];
      const categoryBenchmarkIds = new Set(
        targetCategory.benchmarks.map((b) => b.id)
      );
      filteredResults = results.filter((r) =>
        categoryBenchmarkIds.has(r.benchmarkId)
      );
    }
  }

  const modelScoreMap = new Map<
    string,
    {
      totalScore: number;
      count: number;
      categoryScores: Map<string, { totalScore: number; count: number }>;
    }
  >();

  for (const result of filteredResults) {
    const existing = modelScoreMap.get(result.modelId) ?? {
      totalScore: 0,
      count: 0,
      categoryScores: new Map<string, { totalScore: number; count: number }>(),
    };

    existing.totalScore += result.score;
    existing.count += 1;

    const catSlug = result.benchmark.category.slug;
    const catExisting = existing.categoryScores.get(catSlug) ?? {
      totalScore: 0,
      count: 0,
    };
    catExisting.totalScore += result.score;
    catExisting.count += 1;
    existing.categoryScores.set(catSlug, catExisting);

    modelScoreMap.set(result.modelId, existing);
  }

  const overallRanking = models
    .map((model) => {
      const data = modelScoreMap.get(model.id);
      if (!data || data.count === 0) {
        return {
          model,
          overallScore: 0,
          categoryScores: {} as Record<string, number>,
          numBenchmarks: 0,
        };
      }
      const overallScore = data.totalScore / data.count;
      const categoryScores: Record<string, number> = {};
      for (const [catSlug, catData] of data.categoryScores) {
        categoryScores[catSlug] = catData.totalScore / catData.count;
      }
      return {
        model,
        overallScore: Math.round(overallScore * 100) / 100,
        categoryScores,
        numBenchmarks: data.count,
      };
    })
    .sort((a, b) => b.overallScore - a.overallScore)
    .map((entry, index) => ({ rank: index + 1, ...entry }));

  const start = (pagination.page - 1) * pagination.limit;
  const pagedResults = filteredResults.slice(
    start,
    start + pagination.limit
  );

  return {
    categories: filteredCategories,
    models,
    results: pagedResults,
    overallRanking,
    pagination: buildPaginationMeta(pagination, filteredResults.length),
  };
}

/* ===== Benchmarks ===== */

export async function getBenchmarks() {
  const categories = await db.benchmarkCategory.findMany({
    include: { benchmarks: { orderBy: { name: "asc" } } },
    orderBy: { order: "asc" },
  });

  const results = await db.evaluationResult.findMany({
    include: { model: true },
  });

  const resultsByBenchmark = new Map<string, typeof results>();
  for (const result of results) {
    const existing = resultsByBenchmark.get(result.benchmarkId) ?? [];
    existing.push(result);
    resultsByBenchmark.set(result.benchmarkId, existing);
  }

  const benchmarksGrouped = categories.map((category) => ({
    ...category,
    benchmarks: category.benchmarks.map((benchmark) => {
      const benchmarkResults = resultsByBenchmark.get(benchmark.id) ?? [];
      const modelRankings = benchmarkResults
        .sort((a, b) => b.score - a.score)
        .map((result, index) => ({
          rank: index + 1,
          modelId: result.model.id,
          modelName: result.model.name,
          modelSlug: result.model.slug,
          provider: result.model.provider,
          score: result.score,
          accuracy: result.accuracy,
          f1Score: result.f1Score,
          latencyMs: result.latencyMs,
          costUsd: result.costUsd,
        }));

      return { ...benchmark, modelRankings };
    }),
  }));

  return { categories: benchmarksGrouped };
}

/* ===== Models ===== */

export async function getModels(options?: { pagination?: PaginationParams }) {
  const pagination = options?.pagination ?? { page: 1, limit: 100 };

  const models = await db.aIModel.findMany({ orderBy: { name: "asc" } });

  const results = await db.evaluationResult.findMany({
    include: { benchmark: { include: { category: true } } },
  });

  const categories = await db.benchmarkCategory.findMany({
    orderBy: { order: "asc" },
  });

  const modelsWithScores = models.map((model) => {
    const modelResults = results.filter((r) => r.modelId === model.id);

    const overallScore =
      modelResults.length > 0
        ? Math.round(
            (modelResults.reduce((sum, r) => sum + r.score, 0) /
              modelResults.length) *
              100
          ) / 100
        : 0;

    const categoryScores: Record<string, number> = {};
    for (const category of categories) {
      const catResults = modelResults.filter(
        (r) => r.benchmark.category.slug === category.slug
      );
      if (catResults.length > 0) {
        categoryScores[category.slug] =
          Math.round(
            (catResults.reduce((sum, r) => sum + r.score, 0) /
              catResults.length) *
            100
          ) / 100;
      } else {
        categoryScores[category.slug] = 0;
      }
    }

    const avgLatencyMs =
      modelResults.length > 0
        ? Math.round(
            modelResults.reduce((sum, r) => sum + (r.latencyMs ?? 0), 0) /
              modelResults.length
          )
        : 0;

    const avgCostUsd =
      modelResults.length > 0
        ? Math.round(
            (modelResults.reduce((sum, r) => sum + (r.costUsd ?? 0), 0) /
              modelResults.length) *
              1000
          ) / 1000
        : 0;

    return {
      ...model,
      overallScore,
      categoryScores,
      numResults: modelResults.length,
      avgLatencyMs,
      avgCostUsd,
    };
  });

  const rankedModels = modelsWithScores
    .sort((a, b) => b.overallScore - a.overallScore)
    .map((entry, index) => ({ rank: index + 1, ...entry }));

  const start = (pagination.page - 1) * pagination.limit;
  const pagedModels = rankedModels.slice(start, start + pagination.limit);

  return {
    categories,
    models: pagedModels,
    pagination: buildPaginationMeta(pagination, rankedModels.length),
  };
}

/* ===== Single model detail ===== */

export interface ModelDetail {
  model: {
    id: string;
    slug: string;
    name: string;
    provider: string;
    version: string | null;
    description: string | null;
  };
  overallScore: number;
  rank: number;
  totalModels: number;
  categoryScores: { slug: string; name: string; score: number }[];
  benchmarkResults: {
    benchmarkSlug: string;
    benchmarkName: string;
    categoryName: string;
    categorySlug: string;
    score: number;
    accuracy: number | null;
    f1Score: number | null;
    latencyMs: number | null;
    costUsd: number | null;
    numCorrect: number | null;
    numTotal: number | null;
    source: string | null;
    evaluatedAt: Date;
  }[];
}

/**
 * Full profile for one model: rank, category scores, and per-benchmark
 * results with provenance. Returns null when the slug doesn't exist.
 */
export async function getModelDetail(slug: string): Promise<ModelDetail | null> {
  const model = await db.aIModel.findUnique({ where: { slug } });
  if (!model) return null;

  const results = await db.evaluationResult.findMany({
    where: { modelId: model.id },
    include: { benchmark: { include: { category: true } } },
    orderBy: { score: "desc" },
  });

  // Rank among all models that have results
  const allResults = await db.evaluationResult.findMany({
    include: { model: true },
  });

  const modelAvg = new Map<string, { total: number; count: number }>();
  for (const r of allResults) {
    const entry = modelAvg.get(r.modelId) ?? { total: 0, count: 0 };
    entry.total += r.score;
    entry.count += 1;
    modelAvg.set(r.modelId, entry);
  }

  const ranked = [...modelAvg.entries()]
    .map(([id, d]) => ({ id, avg: d.total / d.count }))
    .sort((a, b) => b.avg - a.avg);

  const rank = ranked.findIndex((e) => e.id === model.id) + 1;

  // Category scores
  const categoryScoresMap = new Map<
    string,
    { name: string; total: number; count: number }
  >();
  for (const r of results) {
    const catSlug = r.benchmark.category.slug;
    const entry = categoryScoresMap.get(catSlug) ?? {
      name: r.benchmark.category.name,
      total: 0,
      count: 0,
    };
    entry.total += r.score;
    entry.count += 1;
    categoryScoresMap.set(catSlug, entry);
  }

  const categoryScores = [...categoryScoresMap.entries()].map(([slug, d]) => ({
    slug,
    name: d.name,
    score: Math.round((d.total / d.count) * 100) / 100,
  }));

  const overallScore =
    results.length > 0
      ? Math.round((results.reduce((s, r) => s + r.score, 0) / results.length) * 100) / 100
      : 0;

  return {
    model: {
      id: model.id,
      slug: model.slug,
      name: model.name,
      provider: model.provider,
      version: model.version,
      description: model.description,
    },
    overallScore,
    rank: rank > 0 ? rank : ranked.length + 1,
    totalModels: ranked.length,
    categoryScores,
    benchmarkResults: results.map((r) => ({
      benchmarkSlug: r.benchmark.slug,
      benchmarkName: r.benchmark.name,
      categoryName: r.benchmark.category.name,
      categorySlug: r.benchmark.category.slug,
      score: r.score,
      accuracy: r.accuracy,
      f1Score: r.f1Score,
      latencyMs: r.latencyMs,
      costUsd: r.costUsd,
      numCorrect: r.numCorrect,
      numTotal: r.numTotal,
      source: r.source,
      evaluatedAt: r.evaluatedAt,
    })),
  };
}

/** All model slugs, for generateStaticParams / sitemap. */
export async function getAllModelSlugs(): Promise<string[]> {
  const models = await db.aIModel.findMany({ select: { slug: true } });
  return models.map((m) => m.slug);
}

/* ===== Homepage initial data (server component) ===== */

export interface InitialPageData {
  stats: Awaited<ReturnType<typeof getStats>> | null;
  leaderboard: Awaited<ReturnType<typeof getLeaderboard>> | null;
  benchmarks: Awaited<ReturnType<typeof getBenchmarks>> | null;
  models: Awaited<ReturnType<typeof getModels>> | null;
}

/**
 * Fetch everything the homepage needs, degrading gracefully: any query that
 * fails (e.g. database unreachable) becomes null instead of breaking the page.
 */
export async function getInitialPageData(): Promise<InitialPageData> {
  const [stats, leaderboard, benchmarks, models] = await Promise.allSettled([
    getStats(),
    getLeaderboard(),
    getBenchmarks(),
    getModels(),
  ]);

  return {
    stats: stats.status === "fulfilled" ? stats.value : null,
    leaderboard: leaderboard.status === "fulfilled" ? leaderboard.value : null,
    benchmarks:
      benchmarks.status === "fulfilled" ? benchmarks.value : null,
    models: models.status === "fulfilled" ? models.value : null,
  };
}

// Re-export for route type annotations
export type { Prisma };

// Keep Prisma import used even if unused above (type-only re-export).