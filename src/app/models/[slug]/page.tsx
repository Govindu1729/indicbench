import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Trophy, Zap, DollarSign, Clock, BarChart3 } from "lucide-react";
import { getModelDetail, getAllModelSlugs } from "@/lib/data";
import { ModelTierBadge } from "@/components/model-tier-badge";

interface ModelPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  // Dynamic DB-backed slugs; fall back to empty (SSR per-request) when the
  // database is unreachable at build time.
  try {
    const slugs = await getAllModelSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: ModelPageProps): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getModelDetail(slug).catch(() => null);

  if (!detail) {
    return { title: "Model not found — IndicBench" };
  }

  const { model, overallScore, rank, totalModels } = detail;
  const title = `${model.name} — India AI Benchmark Score | IndicBench`;
  const description = `${model.name} (${model.provider}) scored ${overallScore}% overall on IndicBench — India's AI benchmark suite. Rank #${rank} of ${totalModels} models across Legal, Healthcare, Fintech, Vernacular & Education tasks.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `https://indicbench.iitgn.ac.in/models/${model.slug}`,
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
    alternates: {
      canonical: `https://indicbench.iitgn.ac.in/models/${model.slug}`,
    },
  };
}

function formatNumber(n: number | null): string {
  if (n === null || n === undefined) return "—";
  return n.toLocaleString("en-IN");
}

function formatDate(d: Date): string {
  return new Date(d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function ModelPage({ params }: ModelPageProps) {
  const { slug } = await params;
  const detail = await getModelDetail(slug).catch(() => null);

  if (!detail) notFound();

  const { model, overallScore, rank, totalModels, categoryScores, benchmarkResults } =
    detail;

  return (
    <main className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-[rgba(255,255,255,0.06)]">
        <div className="container mx-auto px-4 py-10">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#55556a] hover:text-[#f59e0b] transition-colors mb-6"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to IndicBench
          </Link>

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-3xl md:text-4xl font-bold text-[#f5f5f7]">
                  {model.name}
                </h1>
                <ModelTierBadge score={overallScore} size="md" />
              </div>
              <p className="mt-2 text-sm text-[#8b8b9e]">
                {model.provider}
                {model.version ? ` · ${model.version}` : ""}
                {model.description ? ` — ${model.description}` : ""}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="glass-card px-4 py-3 rounded-xl border border-[rgba(255,255,255,0.06)] text-center">
                <div className="text-2xl font-bold text-[#f59e0b]">
                  {overallScore}%
                </div>
                <div className="text-[10px] text-[#55556a] uppercase tracking-wider">
                  Overall score
                </div>
              </div>
              <div className="glass-card px-4 py-3 rounded-xl border border-[rgba(255,255,255,0.06)] text-center">
                <div className="text-2xl font-bold text-[#10b981]">
                  #{rank}
                </div>
                <div className="text-[10px] text-[#55556a] uppercase tracking-wider">
                  of {totalModels}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-10 max-w-4xl">
        {/* Category scores */}
        {categoryScores.length > 0 && (
          <section className="mb-10">
            <h2 className="text-lg font-semibold text-[#f5f5f7] mb-4 flex items-center gap-2">
              <BarChart3 className="h-4.5 w-4.5 text-[#f59e0b]" />
              Category performance
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {categoryScores.map((cat) => (
                <div
                  key={cat.slug}
                  className="glass-card p-4 rounded-xl border border-[rgba(255,255,255,0.06)] text-center"
                >
                  <div className="text-xl font-bold text-[#f5f5f7]">
                    {cat.score}%
                  </div>
                  <div className="mt-1 text-[10px] text-[#8b8b9e] leading-tight">
                    {cat.name}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Benchmark results */}
        <section>
          <h2 className="text-lg font-semibold text-[#f5f5f7] mb-4 flex items-center gap-2">
            <Trophy className="h-4.5 w-4.5 text-[#f59e0b]" />
            Benchmark results
          </h2>

          {benchmarkResults.length === 0 ? (
            <div className="glass-card p-8 rounded-xl border border-[rgba(255,255,255,0.06)] text-center">
              <p className="text-sm text-[#8b8b9e]">
                No evaluation results recorded for this model yet.
              </p>
            </div>
          ) : (
            <div className="glass-card rounded-xl border border-[rgba(255,255,255,0.06)] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[rgba(255,255,255,0.06)] text-left">
                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#55556a]">
                        Benchmark
                      </th>
                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#55556a]">
                        Score
                      </th>
                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#55556a]">
                        Correct
                      </th>
                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#55556a]">
                        Latency
                      </th>
                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#55556a]">
                        Source
                      </th>
                      <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#55556a]">
                        Evaluated
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {benchmarkResults.map((r) => (
                      <tr
                        key={r.benchmarkSlug}
                        className="border-b border-[rgba(255,255,255,0.04)] last:border-0"
                      >
                        <td className="px-4 py-3">
                          <div className="font-medium text-[#f5f5f7]">
                            {r.benchmarkName}
                          </div>
                          <div className="text-[10px] text-[#55556a]">
                            {r.categoryName}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className="font-semibold"
                            style={{
                              color:
                                r.score >= 80
                                  ? "#10b981"
                                  : r.score >= 60
                                    ? "#f59e0b"
                                    : r.score >= 40
                                      ? "#f97316"
                                      : "#ef4444",
                            }}
                          >
                            {r.score}%
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[#8b8b9e]">
                          {r.numCorrect != null && r.numTotal != null
                            ? `${r.numCorrect}/${r.numTotal}`
                            : "—"}
                        </td>
                        <td className="px-4 py-3 text-[#8b8b9e]">
                          {r.latencyMs != null ? `${r.latencyMs} ms` : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.08)] text-[#8b8b9e]">
                            {r.source ?? "seed"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[#8b8b9e]">
                          {formatDate(r.evaluatedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* Stats footer */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="glass-card p-4 rounded-xl border border-[rgba(255,255,255,0.06)] flex items-center gap-3">
            <Zap className="h-4 w-4 text-[#f59e0b]" />
            <div>
              <div className="text-sm font-semibold text-[#f5f5f7]">
                {benchmarkResults.filter((r) => r.latencyMs != null).length}
              </div>
              <div className="text-[10px] text-[#55556a]">with latency data</div>
            </div>
          </div>
          <div className="glass-card p-4 rounded-xl border border-[rgba(255,255,255,0.06)] flex items-center gap-3">
            <DollarSign className="h-4 w-4 text-[#10b981]" />
            <div>
              <div className="text-sm font-semibold text-[#f5f5f7]">
                {benchmarkResults.filter((r) => r.costUsd != null).length}
              </div>
              <div className="text-[10px] text-[#55556a]">with cost data</div>
            </div>
          </div>
          <div className="glass-card p-4 rounded-xl border border-[rgba(255,255,255,0.06)] flex items-center gap-3">
            <Clock className="h-4 w-4 text-[#a78bfa]" />
            <div>
              <div className="text-sm font-semibold text-[#f5f5f7]">
                {benchmarkResults.length}
              </div>
              <div className="text-[10px] text-[#55556a]">benchmarks run</div>
            </div>
          </div>
          <div className="glass-card p-4 rounded-xl border border-[rgba(255,255,255,0.06)] flex items-center gap-3">
            <Trophy className="h-4 w-4 text-[#fbbf24]" />
            <div>
              <div className="text-sm font-semibold text-[#f5f5f7]">
                {benchmarkResults.filter((r) => r.score >= 80).length}
              </div>
              <div className="text-[10px] text-[#55556a]">scores ≥ 80%</div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}