import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkRateLimit, getClientIdentifier, rateLimitResponse } from "@/lib/rate-limit";
import sampleQuestions, {
  getQuestionsByCategory,
} from "@/lib/sample-questions";

interface EvaluateRequestBody {
  model: string;
  benchmarkSlug: string;
  sampleSize?: number;
}

/**
 * Sample-question evaluation endpoint.
 *
 * Live model inference is intentionally disabled: the evaluation harness
 * requires a provider API key and per-request budget controls that are not
 * configured yet. Rather than silently returning fabricated scores, this
 * endpoint validates inputs, returns the real sample questions for the
 * benchmark, and reports a clear "not available" status.
 *
 * When live evaluation lands, replace the `status` branch below with the
 * real inference call and keep this response shape for the UI.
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
    const questionsToEval = categoryQuestions.slice(0, numToEval);

    return NextResponse.json({
      status: "unavailable",
      message:
        "Live model evaluation is not yet available. The evaluation harness requires a configured inference provider. Sample questions for this benchmark are shown below — full scored runs will appear here once evaluation is enabled.",
      results: {
        score: null,
        numCorrect: null,
        numTotal: questionsToEval.length,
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
  } catch (error) {
    console.error("Evaluate API error:", error);
    return NextResponse.json(
      { error: "Failed to run evaluation" },
      { status: 500 }
    );
  }
}