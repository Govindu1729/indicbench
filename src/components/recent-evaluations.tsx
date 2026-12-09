"use client";

import { motion } from "framer-motion";
import { useMemo, useCallback } from "react";
import { ExternalLink } from "lucide-react";
import type { LeaderboardResponse, BenchmarksResponse } from "@/lib/api";
import { SectionNumber } from "@/components/section-number";

interface RecentEvaluationsProps {
  leaderboardData: LeaderboardResponse | null;
  benchmarksData: BenchmarksResponse | null;
  isLoading: boolean;
}

/* Mini ScoreGauge for feed entries */
function MiniFeedGauge({ score, size = 20 }: { score: number; size?: number }) {
  const strokeWidth = 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 80 ? "#10b981" : score >= 60 ? "#f59e0b" : "#f97316";
  return (
    <svg width={size} height={size} className="transform -rotate-90 shrink-0">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={strokeWidth} />
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={strokeWidth} strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" />
    </svg>
  );
}

/* Provider badge (mini) */
function MiniProviderBadge({ provider }: { provider: string }) {
  return (
    <span className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[9px] font-medium bg-[rgba(255,255,255,0.05)] text-[#8b8b9e] border border-[rgba(255,255,255,0.08)]">
      {provider}
    </span>
  );
}

/* Category badge (mini) */
function MiniCategoryBadge({ name, color }: { name: string; color: string }) {
  return (
    <span
      className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[9px] font-medium"
      style={{ backgroundColor: `${color}15`, color, border: `1px solid ${color}30` }}
    >
      {name}
    </span>
  );
}

/* Real relative-time formatting from actual evaluation timestamps */
function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "—";
  const diffMs = Date.now() - then;
  if (diffMs < 0) return "just now";
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

interface FeedEntry {
  id: string;
  modelName: string;
  provider: string;
  benchmarkName: string;
  benchmarkSlug: string;
  categoryName: string;
  categoryColor: string;
  score: number;
  relativeTime: string;
  isRecent: boolean;
}

/**
 * Feed entries built strictly from real recorded evaluation results
 * (leaderboardData.results), sorted newest-first. No synthetic scores,
 * no fabricated timestamps — this was audited and corrected on 2026-12-09.
 */
function generateFeedEntries(
  leaderboardData: LeaderboardResponse | null
): FeedEntry[] {
  const results = leaderboardData?.results ?? [];
  if (results.length === 0) return [];

  const sorted = [...results].sort((a, b) => {
    const ta = a.evaluatedAt ? new Date(a.evaluatedAt).getTime() : 0;
    const tb = b.evaluatedAt ? new Date(b.evaluatedAt).getTime() : 0;
    return tb - ta;
  });

  return sorted.slice(0, 10).map((r, i) => ({
    id: r.id,
    modelName: r.model.name,
    provider: r.model.provider,
    benchmarkName: r.benchmark.name,
    benchmarkSlug: r.benchmark.slug,
    categoryName: r.benchmark.category.name,
    categoryColor: r.benchmark.category.color,
    score: r.score,
    relativeTime: formatRelativeTime(r.evaluatedAt),
    isRecent: i < 3,
  }));
}

export function RecentEvaluations({ leaderboardData, benchmarksData, isLoading }: RecentEvaluationsProps) {
  const feedEntries = useMemo(
    () => generateFeedEntries(leaderboardData),
    [leaderboardData]
  );

  const handleViewDetails = useCallback((benchmarkSlug: string) => {
    const benchmarkSection = document.getElementById("benchmarks");
    if (benchmarkSection) {
      benchmarkSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  if (isLoading) {
    return (
      <section className="relative py-16 md:py-20">
        <div className="container mx-auto px-4">
          <div className="h-8 w-48 mx-auto mb-8 rounded-lg bg-[rgba(255,255,255,0.04)]" />
          <div className="max-w-2xl mx-auto space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-16 w-full rounded-xl bg-[rgba(255,255,255,0.03)]" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (feedEntries.length === 0) return null;

  return (
    <section className="relative py-16 md:py-20 overflow-hidden">
      <div className="absolute inset-0 mesh-gradient-section" />

      <div className="container mx-auto px-4 relative z-10">
        {/* Section header */}
        <div className="text-center mb-10">
          <div className="relative flex items-center justify-center gap-3 mb-2">
            <SectionNumber number="08" />
            <h2 className="text-2xl font-bold md:text-3xl font-sans">
              Recent Evaluations
            </h2>
          </div>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-[#8b8b9e]"
          >
            Latest recorded evaluation results, newest first
          </motion.p>
        </div>

        {/* Scrollable feed container */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="max-w-2xl mx-auto"
        >
          <div className="feed-scroll-container max-h-[420px] overflow-y-auto pr-1 space-y-0">
            {feedEntries.map((entry, idx) => (
              <div key={entry.id} className="relative flex items-stretch">
                {/* Timeline line + dot */}
                <div className="flex flex-col items-center w-6 shrink-0 py-2">
                  <div
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      entry.isRecent
                        ? "bg-[#10b981] shadow-[0_0_6px_rgba(16,185,129,0.4)]"
                        : "bg-[#f59e0b] shadow-[0_0_6px_rgba(245,158,11,0.3)]"
                    }`}
                    aria-label={entry.isRecent ? "Recent evaluation" : "Older evaluation"}
                  />
                  {idx < feedEntries.length - 1 && (
                    <div className="flex-1 w-px bg-gradient-to-b from-[rgba(255,255,255,0.08)] to-transparent mt-1" />
                  )}
                </div>

                {/* Card content */}
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                  className="group glass-card glass-card-hover p-3 flex-1 mb-2 flex items-center gap-3"
                >
                  {/* Model + Provider */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-medium text-[#f5f5f7] truncate">{entry.modelName}</span>
                      <MiniProviderBadge provider={entry.provider} />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-[#55556a] truncate">{entry.benchmarkName}</span>
                      <MiniCategoryBadge name={entry.categoryName} color={entry.categoryColor} />
                    </div>
                  </div>

                  {/* Score with mini gauge */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <MiniFeedGauge score={entry.score} />
                    <span className="text-xs font-mono tabular-nums text-[#f5f5f7]">
                      {entry.score.toFixed(1)}
                    </span>
                  </div>

                  {/* Relative time (real) */}
                  <span className="text-[10px] text-[#55556a] shrink-0 tabular-nums font-mono w-16 text-right">
                    {entry.relativeTime}
                  </span>

                  {/* View Details button */}
                  <button
                    onClick={() => handleViewDetails(entry.benchmarkSlug)}
                    className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium text-[#55556a] hover:text-[#f59e0b] hover:bg-[rgba(245,158,11,0.08)] border border-transparent hover:border-[rgba(245,158,11,0.2)] transition-all opacity-0 group-hover:opacity-100"
                    aria-label={`View details for ${entry.benchmarkName}`}
                  >
                    <ExternalLink className="h-3 w-3" />
                    Details
                  </button>
                </motion.div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}