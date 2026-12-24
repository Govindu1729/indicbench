"use client";

import { motion } from "framer-motion";
import { Flag, ShieldCheck, Globe, Coins, Unlock } from "lucide-react";
import { SectionNumber } from "@/components/section-number";

const DIFFERENTIATORS = [
  {
    icon: Flag,
    title: "India-First",
    description: "Built specifically for Indian AI use cases — IPC sections, UPI flows, Ayushman Bharat, NEP 2020 — not translated Western tests.",
    color: "#f59e0b",
  },
  {
    icon: ShieldCheck,
    title: "Expert Validated",
    description: "Questions grounded in authoritative sources — Bare Acts, RBI circulars, NMC guidelines, NCERT curricula.",
    color: "#10b981",
  },
  {
    icon: Globe,
    title: "Multi-Language",
    description: "Pure Hindi, Tamil, Bengali, Telugu and code-mixed Hinglish — India's languages, not just English.",
    color: "#8b5cf6",
  },
  {
    icon: Coins,
    title: "Cost-Aware Scoring",
    description: "Accuracy alone is not enough. We measure latency and token cost too — the metrics that decide deployment.",
    color: "#f97316",
  },
  {
    icon: Unlock,
    title: "Open & Reproducible",
    description: "Evaluation code, prompts and provenance are public. Every score traces back to a real run.",
    color: "#0d9488",
  },
];

export function DifferentiatorsSection() {
  return (
    <section className="relative py-16 md:py-20">
      <div className="absolute inset-0 mesh-gradient-section" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="relative mb-2 text-center">
          <SectionNumber number="02" />
          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-2xl font-bold md:text-3xl font-sans"
          >
            Why IndicBench?
          </motion.h2>
        </div>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-10 text-center text-[#8b8b9e]"
        >
          Key differentiators vs generic AI benchmarks
        </motion.p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {DIFFERENTIATORS.map((diff, i) => {
            const Icon = diff.icon;
            return (
              <motion.div
                key={diff.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className="glass-card glass-card-hover p-5 md:p-6 flex flex-col items-center text-center group"
              >
                {/* Icon */}
                <div
                  className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border"
                  style={{
                    backgroundColor: `${diff.color}12`,
                    color: diff.color,
                    borderColor: `${diff.color}25`,
                  }}
                >
                  <Icon className="h-5 w-5" />
                </div>

                {/* Title */}
                <h3 className="mb-2 text-base font-semibold font-sans text-[#f5f5f7]">
                  {diff.title}
                </h3>

                {/* Description */}
                <p className="text-xs text-[#8b8b9e] leading-relaxed">
                  {diff.description}
                </p>

                {/* Bottom accent line */}
                <div
                  className="mt-4 h-0.5 w-8 rounded-full transition-all duration-300 group-hover:w-12"
                  style={{ backgroundColor: `${diff.color}40` }}
                />
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
