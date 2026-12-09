// IndicBench API fetch helpers — fully typed

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  order: number;
  numBenchmarks?: number;
  topModel?: {
    name: string;
    slug: string;
    provider: string;
    score: number;
  } | null;
  benchmarks?: Benchmark[];
}

export interface Benchmark {
  id: string;
  slug: string;
  name: string;
  description: string;
  categoryId: string;
  category?: Category;
  numQuestions: number;
  difficulty: string;
  /** ISO timestamp when the benchmark was added (from the API). */
  createdAt?: string;
  modelRankings?: ModelRanking[];
}

export interface AIModel {
  id: string;
  slug: string;
  name: string;
  provider: string;
  version?: string | null;
  description?: string | null;
  overallScore?: number;
  categoryScores?: Record<string, number>;
  numResults?: number;
}

export interface ModelRanking {
  rank: number;
  modelId: string;
  modelName: string;
  modelSlug: string;
  provider: string;
  score: number;
  accuracy: number | null;
  f1Score: number | null;
  latencyMs: number | null;
  costUsd: number | null;
  numCorrect?: number | null;
  numTotal?: number | null;
  evaluatedAt?: string;
  version?: string | null;
}

export interface OverallRankingEntry {
  rank: number;
  model: AIModel;
  overallScore: number;
  categoryScores: Record<string, number>;
  numBenchmarks: number;
}

export interface LeaderboardResponse {
  categories: Category[];
  models: AIModel[];
  results: EvaluationResult[];
  overallRanking: OverallRankingEntry[];
}

export interface EvaluationResult {
  id: string;
  modelId: string;
  benchmarkId: string;
  score: number;
  accuracy: number | null;
  f1Score: number | null;
  latencyMs: number | null;
  costUsd: number | null;
  numCorrect: number | null;
  numTotal: number | null;
  /** ISO timestamp when this evaluation was recorded. */
  evaluatedAt?: string;
  model: AIModel;
  benchmark: Benchmark & { category: Category };
}

/* ===== Pagination (API responses) ===== */

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/* ===== Community votes / Elo ===== */

export interface VoteRequest {
  winnerId: string;
  loserId: string;
}

export interface VoteResponse {
  success: boolean;
}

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

export interface StatsResponse {
  totals: {
    benchmarks: number;
    models: number;
    evaluations: number;
    questions: number;
  };
  highestScoringModel: {
    name: string;
    slug: string;
    provider: string;
    overallScore: number;
  } | null;
  categories: Category[];
}

export interface BenchmarksResponse {
  categories: (Category & {
    benchmarks: (Benchmark & { modelRankings: ModelRanking[] })[];
  })[];
}

export interface BenchmarkDetailResponse {
  benchmark: Benchmark & { category: Category };
  modelResults: ModelRanking[];
  totalModels: number;
}

export interface ModelsResponse {
  categories: Category[];
  models: (AIModel & {
    rank: number;
    overallScore: number;
    categoryScores: Record<string, number>;
    numResults: number;
    avgLatencyMs?: number;
    avgCostUsd?: number;
  })[];
}

export interface EvaluateRequest {
  model: string;
  benchmarkSlug: string;
  sampleSize?: number;
}

export interface SampleQuestion {
  question: string;
  expectedAnswer: string;
  modelAnswer: string | null;
  isCorrect: boolean | null;
}

export interface EvaluateResponse {
  status?: "unavailable";
  message?: string;
  results: {
    score: number | null;
    numCorrect: number | null;
    numTotal: number;
    sampleQuestions: SampleQuestion[];
    model: string;
    modelSlug: string;
    benchmark: string;
    benchmarkSlug: string;
    category: string;
    categorySlug: string;
  };
}

const BASE = "";

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(error.error || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchLeaderboard(category?: string): Promise<LeaderboardResponse> {
  const params = category ? `?category=${encodeURIComponent(category)}` : "";
  return fetchJson<LeaderboardResponse>(`/api/leaderboard${params}`);
}

export async function fetchBenchmarks(): Promise<BenchmarksResponse> {
  return fetchJson<BenchmarksResponse>("/api/benchmarks");
}

export async function fetchBenchmarkDetail(slug: string): Promise<BenchmarkDetailResponse> {
  return fetchJson<BenchmarkDetailResponse>(`/api/benchmarks/${encodeURIComponent(slug)}`);
}

export async function fetchModels(): Promise<ModelsResponse> {
  return fetchJson<ModelsResponse>("/api/models");
}

export async function fetchStats(): Promise<StatsResponse> {
  return fetchJson<StatsResponse>("/api/stats");
}

export async function runEvaluation(
  model: string,
  benchmarkSlug: string,
  sampleSize?: number
): Promise<EvaluateResponse> {
  const body: EvaluateRequest = { model, benchmarkSlug, ...(sampleSize ? { sampleSize } : {}) };
  return fetchJson<EvaluateResponse>("/api/evaluate", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/* ===== Submit Benchmark (community contribution) ===== */

export interface SubmitBenchmarkPayload {
  name: string;
  description: string;
  category: string;
  difficulty: string;
  numQuestions: number;
  submitterName: string;
  submitterEmail: string;
  sampleQuestions?: string;
}

export interface SubmitBenchmarkResponse {
  success: boolean;
  id: string;
}

export async function submitBenchmark(
  payload: SubmitBenchmarkPayload
): Promise<SubmitBenchmarkResponse> {
  return fetchJson<SubmitBenchmarkResponse>("/api/submit-benchmark", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/* ===== Performance Trends ===== */

export interface TrendModel {
  name: string;
  slug: string;
  color: string;
  /** Per-timepoint average score; null when the model has no results that month. */
  scores: (number | null)[];
}

export interface TrendsResponse {
  status: "available" | "insufficient-data";
  message?: string;
  timepoints: string[];
  models: TrendModel[];
}

export async function fetchTrends(): Promise<TrendsResponse> {
  return fetchJson<TrendsResponse>("/api/trends");
}

/* ===== Community votes / Elo ===== */

export async function castVote(
  winnerId: string,
  loserId: string
): Promise<VoteResponse> {
  return fetchJson<VoteResponse>("/api/votes", {
    method: "POST",
    body: JSON.stringify({ winnerId, loserId }),
  });
}

export async function fetchElo(): Promise<EloResponse> {
  return fetchJson<EloResponse>("/api/elo");
}
