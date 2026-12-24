"use client";

import { motion } from "framer-motion";
import { AlertTriangle, ShieldCheck, Database, EyeOff, FlaskConical } from "lucide-react";
import { SectionNumber } from "@/components/section-number";

/**
 * Honest-data / limitations section.
 *
 * A benchmark platform earns trust by stating what it does NOT do as clearly
 * as what it does. This section makes the honest-data policy and known
 * limitations explicit — the opposite of the over-claimed, emoji-heavy
 * marketing copy this product is trying to move away from.
 */

const LIMITATIONS = [
  {
    icon: FlaskConical,
    title: "Sample sizes are capped per run",
    body: "Live evaluation runs a bounded sample of each benchmark's questions to control cost and latency. Scores are indicative of a sample, not a full-catalog run, unless stated otherwise.",
    color: "#f59e0b",
  },
  {
    icon: Database,
    title: "Some results are curated, not live",
    body: "Where a model has not been run live, we either omit it or clearly mark the result's provenance. We never fabricate a score to fill a cell — an empty cell is honest, a fake score is not.",
    color: "#10b981",
  },
  {
    icon: EyeOff,
    title: "Grading is imperfect",
    body: "Automatic grading (LLM-judge plus token-overlap fallback) can misjudge open-ended answers. Scores are a signal, not ground truth. Domain experts review flagged cases.",
    color: "#8b5cf6",
  },
  {
    icon: AlertTriangle,
    title: "Benchmarks drift",
    body: "Indian law, policy and language usage change. Benchmarks are versioned and refreshed, but a score from an old version is not directly comparable to a new one.",
    color: "#f97316",
  },
];

const POLICY_POINTS = [
  "Every persisted result carries a provenance string: which model, which run, when.",
  "Latency and token usage are recorded per question, not estimated after the fact.",
  "Evaluation code and prompts are public so any score can be independently re-run.",
  "When the evaluation provider is not configured, the harness reports 'unavailable' — it does not invent results.",
];

export function LimitationsSection() {
  return (
    <section className="relative py-16 md:py-20">
      <div className="absolute inset-0 mesh-gradient-section" aria-hidden="true" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="relative mb-2 text-center">
          <SectionNumber number="09" />
          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-2xl font-bold md:text-3xl font-sans"
          >
            Honest Data &amp; Known Limitations
          </motion.h2>
        </div>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-10 text-center text-[#8b8b9e] max-w-2xl mx-auto"
        >
          We would rather show you an empty cell than a number we can&apos;t defend.
          Here is exactly what our scores do and don&apos;t tell you.
        </motion.p>

        {/* Limitation cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-4xl mx-auto mb-10">
          {LIMITATIONS.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.07 }}
                className="glass-card p-5 flex gap-4 items-start"
              >
                <div
                  className="shrink-0 inline-flex h-9 w-9 items-center justify-center rounded-lg border"
                  style={{ backgroundColor: `${item.color}12`, color: item.color, borderColor: `${item.color}25` }}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#f5f5f7] mb-1">{item.title}</h3>
                  <p className="text-xs text-[#8b8b9e] leading-relaxed">{item.body}</p>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Honest-data policy strip */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="max-w-4xl mx-auto glass-card p-6"
        >
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="h-4 w-4 text-[#10b981]" />
            <h3 className="text-sm font-semibold text-[#f5f5f7]">Our honest-data policy</h3>
          </div>
          <ul className="space-y-2.5">
            {POLICY_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-xs text-[#8b8b9e] leading-relaxed">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#10b981] shrink-0" aria-hidden="true" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
    </section>
  );
}
