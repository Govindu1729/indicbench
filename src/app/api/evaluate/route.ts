import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkRateLimit, getClientIdentifier, rateLimitResponse } from "@/lib/rate-limit";
import sampleQuestions, {
  getQuestionsByCategory,
} from "@/lib/sample-questions";
import { runEvaluation, type HarnessQuestion } from "@/lib/evaluation";

interface EvaluateRequestBody {
  model: string;
  benchmarkSlug: string;
  sampleSize?: number;
}

/**
 * Evaluation endpoint.
 *
 * Runs the shared evaluation harness (src/lib/evaluation.ts). When no
 * inference provider is configured (EVALUATION_PROVIDER env var), the
 * response reports status "unavailable" with the real sample questions —
 * never fabricated scores. The UI handles both states.
 */
export async function POST(request: NextRequest) {
  try {
    // Rate limit: 10 evaluations per 10 minutes per client
    const rate = checkRateLimit(`evaluate:${getClientIdentifier(request)}`, {
      limit: 10,
      windowMs: 10 * 60 * 1000,
    });
    if (!rate.success) return rateLimitResponse(rate.resetAt);

    const body: EvaluateRequestBody = await request.json();
    const { model, benchmarkSlug, sampleSize } = body;

    if (!model || !benchmarkSlug) {
      return NextResponse.json(
        { error: "Missing required fields: model and benchmarkSlug" },
        { status: 400 }
      );
    }

    // Find the benchmark
    const benchmark = await db.benchmark.findUnique({
      where: { slug: benchmarkSlug },
      include: { category: true },
    });

    if (!benchmark) {
      return NextResponse.json(
        { error: `Benchmark "${benchmarkSlug}" not found` },
        { status: 404 }
      );
    }

    // Find the model
    const aiModel = await db.aIModel.findUnique({
      where: { slug: model },
    });

    if (!aiModel) {
      return NextResponse.json(
        { error: `Model "${model}" not found` },
        { status: 404 }
      );
    }

    // Get sample questions for this benchmark's category
    const categorySlug = benchmark.category.slug;
    let categoryQuestions = getQuestionsByCategory(categorySlug);

    if (categoryQuestions.length === 0) {
      categoryQuestions = sampleQuestions;
    }

    if (categoryQuestions.length === 0) {
      return NextResponse.json(
        { error: "No sample questions available for evaluation" },
        { status: 400 }
      );
    }

    const numToEval = Math.min(sampleSize ?? 5, categoryQuestions.length, 10);
    const questionsToEval: HarnessQuestion[] = categoryQuestions
      .slice(0, numToEval)
      .map((q) => ({ question: q.question, expectedAnswer: q.expectedAnswer }));

    // Run the harness (honest: unavailable when no provider configured)
    const harness = await runEvaluation({
      modelSlug: aiModel.slug,
      modelName: aiModel.name,
      benchmarkName: benchmark.name,
      questions: questionsToEval,
    });

    if (harness.status === "unavailable") {
      return NextResponse.json({
        status: "unavailable",
        message: harness.message,
        results: {
          score: null,
          numCorrect: null,
          numTotal: harness.numTotal,
          sampleQuestions: questionsToEval.map((q) => ({
            question: q.question,
            expectedAnswer: q.expectedAnswer,
            modelAnswer: null,
            isCorrect: null,
          })),
          model: aiModel.name,
          modelSlug: aiModel.slug,
          benchmark: benchmark.name,
          benchmarkSlug: benchmark.slug,
          category: benchmark.category.name,
          categorySlug: benchmark.category.slug,
        },
      });
    }

    // Completed run — persist the result and return it
    const score =
      harness.numCorrect != null && harness.numTotal
        ? Math.round((harness.numCorrect / harness.numTotal) * 10000) / 100
        : null;

    await db.evaluationResult.upsert({
      where: {
        modelId_benchmarkId: {
          modelId: aiModel.id,
          benchmarkId: benchmark.id,
        },
      },
      create: {
        modelId: aiModel.id,
        benchmarkId: benchmark.id,
        score: score ?? 0,
        numCorrect: harness.numCorrect,
        numTotal: harness.numTotal,
        latencyMs: harness.avgLatencyMs ?? null,
        source: `live-eval:${process.env.EVALUATION_MODEL ?? "unknown"}`,
        evaluatedAt: new Date(),
      },
      update: {
        score: score ?? 0,
        numCorrect: harness.numCorrect,
        numTotal: harness.numTotal,
        latencyMs: harness.avgLatencyMs ?? null,
        source: `live-eval:${process.env.EVALUATION_MODEL ?? "unknown"}`,
        evaluatedAt: new Date(),
      },
    });

    return NextResponse.json({
      status: "completed",
      results: {
        score,
        numCorrect: harness.numCorrect,
        numTotal: harness.numTotal,
        sampleQuestions: harness.graded.map((g) => ({
          question: g.question,
          expectedAnswer: g.expectedAnswer,
          modelAnswer: g.modelAnswer,
          isCorrect: g.isCorrect,
        })),
        model: aiModel.name,
        modelSlug: aiModel.slug,
        benchmark: benchmark.name,
        benchmarkSlug: benchmark.slug,
        category: benchmark.category.name,
        categorySlug: benchmark.category.slug,
      },
    });
  } catch (error) {
    console.error("Evaluate API error:", error);
    return NextResponse.json(
      { error: "Failed to run evaluation" },
      { status: 500 }
    );
  }
}