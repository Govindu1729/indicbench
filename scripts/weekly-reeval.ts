/**
 * Weekly re-evaluation runner.
 *
 * Re-runs the evaluation harness for a sample of (model, benchmark) pairs
 * and records results via the same data layer the API uses.
 *
 * Honesty policy: if EVALUATION_PROVIDER is not configured (or the runner
 * is not implemented for it), this script exits cleanly with an explicit
 * "skipped" report — it never fabricates or persists scores.
 *
 * Usage:
 *   DATABASE_URL=... EVALUATION_PROVIDER=... npx tsx scripts/weekly-reeval.ts
 *
 * Intended to run from .github/workflows/weekly-reeval.yml, but works
 * locally too.
 */

import { PrismaClient } from "@prisma/client";
import { runEvaluation, type HarnessQuestion } from "../src/lib/evaluation";
import sampleQuestions from "../src/lib/sample-questions";

const db = new PrismaClient();

/** Max samples per run to bound cost. */
const MAX_SAMPLES_PER_MODEL = 3;
const QUESTIONS_PER_SAMPLE = 5;

async function main() {
  const provider = process.env.EVALUATION_PROVIDER;

  console.log(`[weekly-reeval] starting at ${new Date().toISOString()}`);

  if (!provider) {
    console.log(
      "[weekly-reeval] SKIPPED: EVALUATION_PROVIDER is not configured. " +
        "No evaluations were run and no scores were recorded. " +
        "Set EVALUATION_PROVIDER (and implement its runner in src/lib/evaluation.ts) to enable."
    );
    await db.$disconnect();
    return;
  }

  const models = await db.aIModel.findMany({ orderBy: { name: "asc" } });
  const benchmarks = await db.benchmark.findMany({ orderBy: { slug: "asc" } });

  if (models.length === 0 || benchmarks.length === 0) {
    console.log(
      `[weekly-reeval] SKIPPED: database has no models (${models.length}) or benchmarks (${benchmarks.length}).`
    );
    await db.$disconnect();
    return;
  }

  let completed = 0;
  let unavailable = 0;
  let failed = 0;

  for (const model of models) {
    // Pick up to MAX_SAMPLES_PER_MODEL benchmarks for this model
    const targets = benchmarks.slice(0, MAX_SAMPLES_PER_MODEL);

    for (const benchmark of targets) {
      const questions: HarnessQuestion[] = sampleQuestions
        .slice(0, QUESTIONS_PER_SAMPLE)
        .map((q) => ({ question: q.question, expectedAnswer: q.expectedAnswer }));

      if (questions.length === 0) {
        console.log(`[weekly-reeval] no sample questions available; skipping ${model.slug}/${benchmark.slug}`);
        continue;
      }

      try {
        const result = await runEvaluation({
          modelSlug: model.slug,
          modelName: model.name,
          benchmarkName: benchmark.name,
          questions,
        });

        if (result.status === "unavailable") {
          unavailable += 1;
          console.log(
            `[weekly-reeval] UNAVAILABLE ${model.slug}/${benchmark.slug}: ${result.message ?? "provider runner not implemented"}`
          );
          continue;
        }

        // Completed run — upsert the real score
        await db.evaluationResult.upsert({
          where: { modelId_benchmarkId: { modelId: model.id, benchmarkId: benchmark.id } },
          create: {
            modelId: model.id,
            benchmarkId: benchmark.id,
            score: result.score ?? 0,
            evaluatedAt: new Date(),
          },
          update: {
            score: result.score ?? 0,
            evaluatedAt: new Date(),
          },
        });
        completed += 1;
        console.log(
          `[weekly-reeval] COMPLETED ${model.slug}/${benchmark.slug}: score=${result.score}`
        );
      } catch (error) {
        failed += 1;
        console.error(`[weekly-reeval] FAILED ${model.slug}/${benchmark.slug}:`, error);
      }
    }
  }

  console.log(
    `[weekly-reeval] done: completed=${completed} unavailable=${unavailable} failed=${failed}`
  );

  if (completed === 0 && unavailable > 0) {
    console.log(
      "[weekly-reeval] No scores were recorded. The provider runner is configured but not implemented; " +
        "implement it in src/lib/evaluation.ts before scheduling real re-evaluations."
    );
  }

  await db.$disconnect();
}

main().catch(async (error) => {
  console.error("[weekly-reeval] fatal error:", error);
  await db.$disconnect().catch(() => {});
  process.exit(1);
});
