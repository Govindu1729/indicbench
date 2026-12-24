/**
 * Evaluation harness — runs real model inference against benchmark sample
 * questions.
 *
 * Design principles:
 * - Honest by default: when no inference provider is configured
 *   (EVALUATION_PROVIDER unset), the harness reports "unavailable" instead
 *   of fabricating scores.
 * - Provider-agnostic: the runner interface takes a simple `complete()`
 *   function, so new providers (OpenAI, Anthropic, local vLLM) plug in
 *   without touching route logic. The OpenRouter-compatible runner works
 *   with any OpenAI-compatible `/chat/completions` endpoint.
 * - Budget-aware: callers must cap sample size and per-request cost.
 * - Verifiable: every persisted result carries latency, token usage, and a
 *   provenance string so scores can always be traced back to a real run.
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
  /** Model's reasoning/answer latency in ms (0 when not measured). */
  latencyMs?: number;
}

export interface HarnessResult {
  status: "completed" | "unavailable";
  message?: string;
  score: number | null;
  numCorrect: number | null;
  numTotal: number;
  graded: GradedAnswer[];
  /** Average end-to-end latency per question in ms, when measured. */
  avgLatencyMs?: number;
  /** Total completion tokens across all questions, when measured. */
  totalTokens?: number;
  /** Which model/provider actually answered, e.g. "openai/gpt-4o". */
  providerModel?: string;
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

/* ===== OpenRouter-compatible provider ===== */

interface OpenRouterChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface OpenRouterChatResponse {
  choices?: { message?: { content?: string } }[];
  usage?: { total_tokens?: number; completion_tokens?: number };
  error?: { message?: string };
}

/**
 * One chat completion against any OpenAI-compatible `/chat/completions`
 * endpoint (OpenRouter, OpenAI, Together, vLLM, Ollama, ...).
 */
async function openRouterComplete(
  model: string,
  messages: OpenRouterChatMessage[],
  apiKey: string,
  opts: { maxTokens?: number; temperature?: number } = {}
): Promise<{ text: string; latencyMs: number; tokens: number }> {
  const baseUrl =
    process.env.EVALUATION_BASE_URL || "https://openrouter.ai/api/v1";
  const started = Date.now();

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      // Optional attribution headers OpenRouter uses for analytics
      "HTTP-Referer": process.env.EVALUATION_SITE_URL || "https://indicbench.iitgn.ac.in",
      "X-Title": "IndicBench Evaluation",
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: opts.maxTokens ?? 512,
      temperature: opts.temperature ?? 0,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Provider request failed (${res.status}): ${body.slice(0, 200)}`
    );
  }

  const data = (await res.json()) as OpenRouterChatResponse;
  if (data.error) {
    throw new Error(`Provider error: ${data.error.message ?? "unknown"}`);
  }

  const text = data.choices?.[0]?.message?.content ?? "";
  const tokens =
    data.usage?.completion_tokens ?? data.usage?.total_tokens ?? 0;

  return { text, latencyMs: Date.now() - started, tokens };
}

/**
 * LLM-as-a-judge grading: asks a grader model whether the candidate answer
 * is correct against the expected answer. Returns null when the grader call
 * fails, so the caller can fall back to heuristic matching.
 */
async function llmJudge(
  question: string,
  expectedAnswer: string,
  modelAnswer: string,
  judgeModel: string,
  apiKey: string
): Promise<boolean | null> {
  const prompt = [
    {
      role: "system" as const,
      content:
        'You are a strict grader for a benchmark. Compare the candidate answer to the expected answer. They are equivalent if they convey the same meaning (numbers may differ in formatting, language may differ). Reply with exactly one word: CORRECT or INCORRECT.',
    },
    {
      role: "user" as const,
      content: `Question: ${question}\n\nExpected answer: ${expectedAnswer}\n\nCandidate answer: ${modelAnswer}`,
    },
  ];

  try {
    const { text } = await openRouterComplete(judgeModel, prompt, apiKey, {
      maxTokens: 8,
      temperature: 0,
    });
    const verdict = text.trim().toUpperCase();
    if (verdict.startsWith("CORRECT")) return true;
    if (verdict.startsWith("INCORRECT")) return false;
    return null;
  } catch {
    return null;
  }
}

/**
 * Run the evaluation.
 *
 * Provider selection via EVALUATION_PROVIDER:
 * - "openrouter" (default when a key exists): any OpenRouter model id via
 *   EVALUATION_MODEL, judged by EVALUATION_JUDGE_MODEL (defaults to the same
 *   model).
 * - Any other value: explicitly-configured provider without an implemented
 *   runner — fails honestly rather than inventing results.
 * - Unset: reports "unavailable" with no scores fabricated.
 */
export async function runEvaluation(params: {
  modelSlug: string;
  modelName: string;
  benchmarkName: string;
  questions: HarnessQuestion[];
}): Promise<HarnessResult> {
  const { questions } = params;

  const provider = process.env.EVALUATION_PROVIDER;
  const apiKey = process.env.EVALUATION_API_KEY;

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

  if (!apiKey) {
    return {
      status: "unavailable",
      message: `Evaluation provider "${provider}" is configured but EVALUATION_API_KEY is missing. No scores were fabricated.`,
      score: null,
      numCorrect: null,
      numTotal: questions.length,
      graded: [],
    };
  }

  // Only the OpenRouter-compatible runner is implemented so far.
  if (provider !== "openrouter") {
    return {
      status: "unavailable",
      message: `Evaluation provider "${provider}" is configured but its runner is not implemented yet. No scores were fabricated. Supported: "openrouter".`,
      score: null,
      numCorrect: null,
      numTotal: questions.length,
      graded: [],
    };
  }

  const answerModel = process.env.EVALUATION_MODEL;
  if (!answerModel) {
    return {
      status: "unavailable",
      message:
        "EVALUATION_PROVIDER=openrouter requires EVALUATION_MODEL (the model id to evaluate, e.g. \"openai/gpt-4o\"). No scores were fabricated.",
      score: null,
      numCorrect: null,
      numTotal: questions.length,
      graded: [],
    };
  }

  const judgeModel = process.env.EVALUATION_JUDGE_MODEL || answerModel;

  const graded: GradedAnswer[] = [];
  let totalLatency = 0;
  let totalTokens = 0;

  for (const q of questions) {
    try {
      const { text, latencyMs, tokens } = await openRouterComplete(
        answerModel,
        [
          {
            role: "system",
            content:
              "You are answering benchmark questions about India. Be concise and factual. If you are unsure, give your best answer.",
          },
          { role: "user", content: q.question },
        ],
        apiKey
      );

      totalLatency += latencyMs;
      totalTokens += tokens;

      // Grade with the LLM judge when available; fall back to heuristics.
      let isCorrect = await llmJudge(
        q.question,
        q.expectedAnswer,
        text,
        judgeModel,
        apiKey
      );
      if (isCorrect === null) {
        isCorrect = gradeAnswer(text, q.expectedAnswer);
      }

      graded.push({
        question: q.question,
        expectedAnswer: q.expectedAnswer,
        modelAnswer: text,
        isCorrect,
        latencyMs,
      });
    } catch (error) {
      // A single failing question must not sink the whole run; record it as
      // incorrect with the error visible in the answer field.
      graded.push({
        question: q.question,
        expectedAnswer: q.expectedAnswer,
        modelAnswer: `[error] ${error instanceof Error ? error.message : "unknown"}`,
        isCorrect: false,
      });
    }
  }

  const numCorrect = graded.filter((g) => g.isCorrect).length;
  const numTotal = questions.length;
  const score =
    numTotal > 0 ? Math.round((numCorrect / numTotal) * 10000) / 100 : null;

  return {
    status: "completed",
    score,
    numCorrect,
    numTotal,
    graded,
    avgLatencyMs: numTotal > 0 ? Math.round(totalLatency / numTotal) : 0,
    totalTokens,
    providerModel: answerModel,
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