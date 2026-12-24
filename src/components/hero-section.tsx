"use client";

import { motion } from "framer-motion";
import { Zap, Globe, BarChart3, Target, Shield } from "lucide-react";
import { ScoreGauge, AnimatedCounter } from "@/components/shared-ui";

interface HeroSectionProps {
  stats: {
    benchmarks: number;
    models: number;
    evaluations: number;
    questions: number;
  } | null;
}

/**
 * Compact hero section — no more min-h-[85vh] that causes overflow in split windows.
 * Uses relative positioning and contained animations.
 */
interface HeroSectionPropsWithRanking extends HeroSectionProps {
  /** Highest overall score across models, computed from live data. */
  topScore?: number | null;
}

export function HeroSection({ stats, topScore }: HeroSectionPropsWithRanking) {
  const totalBenchmarks = stats?.benchmarks ?? 17;
  // Fallbacks below only render while stats load; keep them in sync with the
  // current catalog (Dec 2026 refresh) to avoid stale numbers flashing.

  return (
    <section className="relative overflow-hidden">
      {/* Subtle background — single restrained gradient, no orbs or noise */}
      <div className="absolute inset-0 mesh-gradient-hero opacity-40" aria-hidden="true" />

      {/* Content */}
      <div className="container mx-auto px-4 relative z-10 text-center py-10 sm:py-14 md:py-16">
        {/* Small-caps label */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-4 inline-flex items-center gap-2 rounded-full px-4 py-1.5 glass-card"
        >
          <div className="w-2 h-2 rounded-full bg-[#f59e0b]" />
          <span className="text-[10px] sm:text-xs font-medium uppercase tracking-[0.15em] text-[#8b8b9e]">
            India&apos;s AI Benchmark
          </span>
        </motion.div>

        {/* Heading */}
        <motion.h1
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mb-4 text-4xl sm:text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight font-sans text-[#f5f5f7]"
        >
          IndicBench
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mx-auto mb-6 max-w-xl text-xs sm:text-sm text-[#8b8b9e] md:text-base leading-relaxed px-4"
        >
          India's first comprehensive AI benchmark suite — evaluating LLMs on Legal,
          Healthcare, Fintech, Vernacular &amp; Education tasks that matter for a billion people.
        </motion.p>

        {/* Stats as compact glass cards */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mx-auto mb-6 grid max-w-2xl grid-cols-2 gap-2 sm:gap-3 md:flex md:items-center md:justify-center md:gap-3"
        >
          {[
            { value: stats?.benchmarks ?? 17, label: "Benchmarks", gauge: 85 },
            { value: stats?.models ?? 23, label: "AI Models", gauge: 70 },
            { value: stats?.evaluations ?? 391, label: "Evaluations", gauge: 92 },
            { value: stats?.questions ?? 3500, label: "Questions", gauge: 78 },
          ].map((stat) => (
            <div
              key={stat.label}
              className="glass-card glass-card-hover flex items-center gap-2 px-3 py-2.5 sm:px-4 sm:py-3"
            >
              <ScoreGauge score={stat.gauge} size={30} strokeWidth={2.5} />
              <div className="text-left">
                <div className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#f5f5f7] md:text-xl">
                  <AnimatedCounter target={stat.value} />
                </div>
                <div className="text-[8px] sm:text-[9px] text-[#55556a] uppercase tracking-widest">{stat.label}</div>
              </div>
            </div>
          ))}
        </motion.div>

        {/* Institutional attribution — factual only, no adoption claims */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="flex flex-col items-center gap-2"
        >
          <div className="institutional-badge">
            <Shield className="h-3 w-3 text-[#f59e0b]" />
            <span className="text-[9px] sm:text-[10px] font-medium text-[#8b8b9e] tracking-wider uppercase">
              Built at IIT Gandhinagar
            </span>
          </div>
          <div className="flex items-center justify-center gap-2 text-[9px] sm:text-[10px] text-[#55556a] tracking-wider uppercase">
            <span className="inline-flex items-center gap-1">
              <span className="w-1 h-1 rounded-full bg-[#f59e0b]" />
              Open source
            </span>
            <span className="text-[#33334a]">·</span>
            <a
              href="/methodology"
              className="inline-flex items-center gap-1 hover:text-[#8b8b9e] transition-colors"
            >
              <span className="w-1 h-1 rounded-full bg-[#10b981]" />
              Honest methodology
            </a>
          </div>
        </motion.div>
      </div>

      {/* Stats Bar — compact horizontal strip */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.5 }}
        className="relative z-10 border-t border-[rgba(255,255,255,0.04)] bg-[rgba(10,10,15,0.5)] backdrop-blur-sm"
      >
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4">
            {[
              { icon: Zap, value: totalBenchmarks, label: "Domain Benchmarks", color: "#f59e0b" },
              { icon: Globe, value: 5, label: "Indian Languages", color: "#10b981" },
              { icon: BarChart3, value: stats?.evaluations ?? 391, label: "Eval Runs", color: "#a78bfa" },
              { icon: Target, value: topScore ?? 0, label: "Top Score", color: "#f97316", suffix: "%" },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className={`flex items-center justify-center gap-2 py-2.5 sm:py-3 ${idx < 2 ? "border-b border-[rgba(255,255,255,0.04)] md:border-b-0" : ""}`}
                >
                  <Icon className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" style={{ color: item.color }} />
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xs sm:text-sm font-bold text-[#f5f5f7] font-mono tabular-nums">
                      <AnimatedCounter target={item.value} suffix={item.suffix ?? ""} />
                    </span>
                    <span className="hidden sm:inline text-[8px] sm:text-[9px] text-[#55556a] uppercase tracking-wider">
                      {item.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
