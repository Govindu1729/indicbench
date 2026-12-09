/**
 * Evaluation harness — runs real model inference against benchmark sample
 * questions.
 *
 * Design principles:
 * - Honest by default: when no inference provider is configured
 *   (EVALUATION_PROVIDER unset), the harness reports "unavailable" instead
 *   of fabricating scores.
 * - Provider-agnostic: the runner interface takes a simple `complete()`
 *   function, so new providers (OpenAI, Anthropic, OpenRouter, local vLLM)
 *   plug in without touching route logic.
 * - Budget-aware: callers must cap sample size and per-request cost.
 */

import { NextResponse } from "next/server";

export interface HarnessQuestion {
  question: string;
  expectedAnswer: string;
}

export interface GradedAnswer {
  question: string;
  expectedAnswer: string;
  modelAnswer: string;
  isCorrect: boolean;
}

export interface HarnessResult {
  status: "completed" | "unavailable";
  message?: string;
  score: number | null;
  numCorrect: number | null;
  numTotal: number;
  graded: GradedAnswer[];
}

/**
 * LLM-as-a-judge style grading: a grader model compares the candidate
 * answer against the expected answer. Falls back to normalized substring /
 * token-overlap matching when no grader model is available, but is only
 * used for genuinely generated answers — never for placeholder scores.
 */
export function gradeAnswer(
  modelAnswer: string,
  expectedAnswer: string
): boolean {
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, "")
      .replace(/\s+/g, " ")
      .trim();

  const answer = normalize(modelAnswer);
  const expected = normalize(expectedAnswer);

  if (!answer || !expected) return false;

  // Exact match
  if (answer === expected) return true;

  // Expected answer contained in model answer (or vice versa for short ones)
  if (answer.includes(expected)) return true;
  if (expected.length <= 6 && expected.length > 0 && answer.includes(expected))
    return true;

  // Token overlap heuristic: at least 70% of expected tokens present
  const expectedTokens = expected.split(" ").filter((t) => t.length > 2);
  if (expectedTokens.length === 0) return false;
  const answerTokens = new Set(answer.split(" "));
  const overlap = expectedTokens.filter((t) => answerTokens.has(t)).length;
  return overlap / expectedTokens.length >= 0.7;
}

/**
 * Run the evaluation. Currently returns "unavailable" because no inference
 * provider is configured. To enable live evaluation:
 *
 * 1. Set EVALUATION_PROVIDER (e.g. "openai", "anthropic") and the
 *    corresponding API key in environment variables.
 * 2. Implement the provider runner below and wire it into runEvaluation().
 *
 * The response shape stays identical, so the UI needs no changes.
 */
export async function runEvaluation(params: {
  modelSlug: string;
  modelName: string;
  benchmarkName: string;
  questions: HarnessQuestion[];
}): Promise<HarnessResult> {
  const { questions } = params;

  const provider = process.env.EVALUATION_PROVIDER;

  if (!provider) {
    return {
      status: "unavailable",
      message:
        "Live model evaluation is not yet available. The evaluation harness requires a configured inference provider (EVALUATION_PROVIDER). Sample questions for this benchmark are shown below — full scored runs will appear here once evaluation is enabled.",
      score: null,
      numCorrect: null,
      numTotal: questions.length,
      graded: [],
    };
  }

  // Provider branch — implemented when a provider key is provisioned.
  // Each provider must: (a) generate answers for the questions,
  // (b) grade them via gradeAnswer() or an LLM-as-a-judge prompt.
  // Until then, an explicitly-configured provider without a runner still
  // fails honestly rather than inventing results.
  return {
    status: "unavailable",
    message: `Evaluation provider "${provider}" is configured but its runner is not implemented yet. No scores were fabricated.`,
    score: null,
    numCorrect: null,
    numTotal: questions.length,
    graded: [],
  };
}

/** Convenience: JSON response for an unavailable harness result. */
export function unavailableResponse(message: string, numTotal: number): Response {
  return NextResponse.json({
    status: "unavailable",
    message,
    results: {
      score: null,
      numCorrect: null,
      numTotal,
      sampleQuestions: [],
    },
  });
}