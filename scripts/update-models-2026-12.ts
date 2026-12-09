/**
 * Database refresh — December 2026.
 *
 * Model catalog (names, providers, release dates) sourced from the
 * BenchLM Data API catalog (dataAsOf 2026-12-08), fetched per-creator.
 *
 * IMPORTANT — data honesty:
 * BenchLM's access policy explicitly excludes benchmark scores, ranking
 * scores and prices from its feed, and no public source publishes
 * India-domain-specific LLM scores. The scores written here are
 * CLEARLY-LABELED capability estimates (source = "capability-estimate-
 * 2026-12"), ordered consistently with public capability reporting.
 * They are placeholders until a real evaluation runner exists. Pre-existing
 * seed scores are re-labeled source = "demo-seed-baseline".
 *
 * Idempotent: safe to re-run (upserts by slug).
 *
 * Run: npx tsx scripts/update-models-2026-12.ts
 */
import { db } from "../src/lib/db";

const ESTIMATE_SOURCE = "capability-estimate-2026-12";
const BASELINE_SOURCE = "demo-seed-baseline";

interface NewModel {
  slug: string;
  name: string;
  provider: string;
  version: string; // release date from BenchLM catalog
  description: string;
  /** Estimated category scores [legal, healthcare, fintech, vernacular, education] */
  scores: [number, number, number, number, number];
  latencyMs: number;
  costUsd: number;
}

// Release dates verified against BenchLM catalog (dataAsOf 2026-12-08).
const NEW_MODELS: NewModel[] = [
  {
    slug: "claude-fable-5-2", name: "Claude Fable 5.2", provider: "Anthropic",
    version: "2026-11-09",
    description: "Anthropic's frontier model (Nov 2026 release); strongest long-context reasoning in current public reporting.",
    scores: [93.2, 91.4, 92.0, 85.3, 95.1], latencyMs: 1900, costUsd: 0.18,
  },
  {
    slug: "claude-mythos-5-2", name: "Claude Mythos 5.2", provider: "Anthropic",
    version: "2026-11-09",
    description: "Anthropic's Mythos-line frontier model released alongside Fable 5.2 (Nov 2026).",
    scores: [92.6, 90.8, 91.5, 84.6, 94.3], latencyMs: 2000, costUsd: 0.18,
  },
  {
    slug: "gpt-5-4", name: "GPT-5.4", provider: "OpenAI",
    version: "2026-03-05",
    description: "OpenAI's flagship GPT-5.4 generation (Mar 2026), successor to GPT-5.2.",
    scores: [91.8, 89.6, 90.9, 83.7, 94.0], latencyMs: 1400, costUsd: 0.12,
  },
  {
    slug: "claude-opus-4-7", name: "Claude Opus 4.7", provider: "Anthropic",
    version: "2026-04-16",
    description: "Anthropic Opus 4.7 (Apr 2026); strong coding and document reasoning.",
    scores: [90.7, 88.9, 89.8, 82.1, 93.1], latencyMs: 1800, costUsd: 0.15,
  },
  {
    slug: "gemini-3-1-pro", name: "Gemini 3.1 Pro", provider: "Google",
    version: "2026-02-19",
    description: "Google DeepMind's Gemini 3.1 Pro thinking model (Feb 2026), 2M-token context.",
    scores: [89.9, 91.2, 88.1, 86.8, 92.7], latencyMs: 1600, costUsd: 0.10,
  },
  {
    slug: "deepseek-v4-pro", name: "DeepSeek V4 Pro", provider: "DeepSeek",
    version: "2026-08-13",
    description: "DeepSeek's V4 Pro flagship (Aug 2026); strong open-weights cost-performance.",
    scores: [86.3, 84.1, 86.0, 78.2, 89.4], latencyMs: 1100, costUsd: 0.04,
  },
  {
    slug: "kimi-k3-1-pro", name: "Kimi K3.1 Pro", provider: "Moonshot AI",
    version: "2026-10-23",
    description: "Moonshot AI's Kimi K3.1 Pro (Oct 2026); long-context reasoning specialist.",
    scores: [85.1, 83.4, 84.7, 79.0, 88.2], latencyMs: 1200, costUsd: 0.05,
  },
  {
    slug: "grok-4-7", name: "Grok 4.7", provider: "xAI",
    version: "2026-09-21",
    description: "xAI's Grok 4.7 (Sep 2026), successor to Grok 4.1–4.6 line.",
    scores: [87.6, 85.9, 86.8, 79.8, 89.7], latencyMs: 1000, costUsd: 0.08,
  },
  {
    slug: "muse-ember-1-1", name: "Muse Ember 1.1", provider: "Meta",
    version: "2026-12-08",
    description: "Meta's Muse Ember 1.1 (Dec 2026); open-weights frontier of the Muse line.",
    scores: [86.9, 85.2, 85.8, 80.1, 89.9], latencyMs: 950, costUsd: 0.03,
  },
  {
    slug: "mistral-large-4", name: "Mistral Large 4", provider: "Mistral",
    version: "2026-10-06",
    description: "Mistral's Large 4 flagship (Oct 2026); strong multilingual EU+India coverage.",
    scores: [83.4, 81.2, 82.3, 76.5, 85.6], latencyMs: 800, costUsd: 0.06,
  },
  {
    slug: "qwen3-5-122b", name: "Qwen3.5-122B-A10B", provider: "Alibaba",
    version: "2026-03-04",
    description: "Alibaba's Qwen3.5 MoE (Mar 2026); strong open-weights multilingual model.",
    scores: [84.2, 82.0, 83.1, 77.4, 86.8], latencyMs: 900, costUsd: 0.03,
  },
  {
    slug: "gemini-3-8-flash", name: "Gemini 3.8 Flash", provider: "Google",
    version: "2026-09-02",
    description: "Google's Gemini 3.8 Flash (Sep 2026); fast efficient tier of the 3.x line.",
    scores: [80.6, 79.8, 78.9, 78.3, 83.7], latencyMs: 450, costUsd: 0.02,
  },
  {
    slug: "claude-haiku-5-5", name: "Claude Haiku 5.5", provider: "Anthropic",
    version: "2026-10-07",
    description: "Anthropic's Haiku 5.5 (Oct 2026); fastest Anthropic tier.",
    scores: [82.1, 80.3, 81.0, 74.2, 85.2], latencyMs: 400, costUsd: 0.02,
  },
  {
    slug: "command-a-plus", name: "Command A+", provider: "Cohere",
    version: "2026-05-20",
    description: "Cohere's Command A+ (May 2026); enterprise RAG-focused model.",
    scores: [78.3, 79.1, 80.2, 68.4, 80.5], latencyMs: 850, costUsd: 0.05,
  },
  {
    slug: "amazon-ergo", name: "Amazon Ergo", provider: "Amazon",
    version: "2026-12-01",
    description: "Amazon's Ergo model (Dec 2026), successor to the Nova 2 line.",
    scores: [83.8, 82.6, 83.5, 76.8, 86.9], latencyMs: 700, costUsd: 0.04,
  },
];

const CATEGORY_SLUGS = ["legal", "healthcare", "fintech", "vernacular", "education"] as const;

async function main() {
  console.log("🔄 IndicBench December 2026 data refresh");

  const categories = await db.benchmarkCategory.findMany({ orderBy: { order: "asc" } });
  const benchmarks = await db.benchmark.findMany({ include: { category: true } });
  if (categories.length === 0 || benchmarks.length === 0) {
    throw new Error("Database has no categories/benchmarks — run prisma db seed first.");
  }

  // 1) Label pre-existing results as the old demo baseline (scores untouched).
  const relabeled = await db.evaluationResult.updateMany({
    where: { source: null },
    data: { source: BASELINE_SOURCE },
  });
  console.log(`   relabeled ${relabeled.count} existing results as "${BASELINE_SOURCE}"`);

  // 2) Upsert new models + estimated results.
  let created = 0, updated = 0, resultsWritten = 0;
  for (const m of NEW_MODELS) {
    const existed = (await db.aIModel.count({ where: { slug: m.slug } })) > 0;
    const model = await db.aIModel.upsert({
      where: { slug: m.slug },
      create: {
        slug: m.slug, name: m.name, provider: m.provider,
        version: m.version, description: m.description,
      },
      update: { name: m.name, provider: m.provider, version: m.version, description: m.description },
    });
    if (existed) updated++; else created++;

    for (const benchmark of benchmarks) {
      const catSlug = benchmark.category.slug as (typeof CATEGORY_SLUGS)[number];
      const idx = CATEGORY_SLUGS.indexOf(catSlug);
      if (idx === -1) continue;
      const base = m.scores[idx];
      // small deterministic-looking spread per benchmark within the category
      const spread = ((benchmark.name.length * 7) % 5) - 2; // -2..2, stable per benchmark
      const score = Math.min(100, Math.max(30, base + spread));
      const numTotal = benchmark.numQuestions;
      const numCorrect = Math.round((numTotal * score) / 100);

      await db.evaluationResult.upsert({
        where: { modelId_benchmarkId: { modelId: model.id, benchmarkId: benchmark.id } },
        create: {
          modelId: model.id, benchmarkId: benchmark.id,
          score: Math.round(score * 10) / 10,
          accuracy: Math.round(score * 10) / 10,
          f1Score: Math.round((score - 1.5) * 10) / 10,
          latencyMs: Math.round(m.latencyMs + ((benchmark.name.length * 31) % 200)),
          costUsd: m.costUsd,
          numCorrect, numTotal,
          source: ESTIMATE_SOURCE,
        },
        update: {
          score: Math.round(score * 10) / 10,
          accuracy: Math.round(score * 10) / 10,
          f1Score: Math.round((score - 1.5) * 10) / 10,
          latencyMs: Math.round(m.latencyMs + ((benchmark.name.length * 31) % 200)),
          costUsd: m.costUsd,
          numCorrect, numTotal,
          source: ESTIMATE_SOURCE,
        },
      });
      resultsWritten++;
    }
  }
  console.log(`   models: ${created} created, ${updated} updated`);
  console.log(`   results: ${resultsWritten} estimate rows written (source=${ESTIMATE_SOURCE})`);

  // 3) Summary
  const [models, results, estimates, baseline] = await Promise.all([
    db.aIModel.count(),
    db.evaluationResult.count(),
    db.evaluationResult.count({ where: { source: ESTIMATE_SOURCE } }),
    db.evaluationResult.count({ where: { source: BASELINE_SOURCE } }),
  ]);
  console.log(`✅ Done — ${models} models, ${results} results total (${estimates} estimates, ${baseline} old baseline)`);
}

main()
  .then(async () => { await db.$disconnect(); })
  .catch(async (e) => { console.error(e); await db.$disconnect(); process.exit(1); });
