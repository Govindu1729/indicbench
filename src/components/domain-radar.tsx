"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { ModelsResponse } from "@/lib/api";

const DOMAINS = [
  { key: "legal", label: "Legal", icon: "⚖️" },
  { key: "healthcare", label: "Healthcare", icon: "🏥" },
  { key: "fintech", label: "Fintech", icon: "💰" },
  { key: "vernacular", label: "Vernacular", icon: "🗣️" },
  { key: "education", label: "Education", icon: "📚" },
] as const;

/* Positional palette — assigned to models by rank, not hardcoded per model */
const MODEL_COLORS: { fill: string; stroke: string; dot: string }[] = [
  { fill: "rgba(245,158,11,0.15)", stroke: "#f59e0b", dot: "#f59e0b" },
  { fill: "rgba(16,185,129,0.15)", stroke: "#10b981", dot: "#10b981" },
  { fill: "rgba(59,130,246,0.15)", stroke: "#3b82f6", dot: "#3b82f6" },
  { fill: "rgba(249,115,22,0.15)", stroke: "#f97316", dot: "#f97316" },
  { fill: "rgba(139,139,158,0.15)", stroke: "#8b8b9e", dot: "#8b8b9e" },
];

const SIZE = 300;
const CENTER = SIZE / 2;
const MAX_RADIUS = 110;

function polarToCartesian(angle: number, radius: number) {
  return {
    x: CENTER + radius * Math.cos(angle - Math.PI / 2),
    y: CENTER + radius * Math.sin(angle - Math.PI / 2),
  };
}

function getPolygonPoints(scores: Record<string, number>, animProgress: number) {
  return DOMAINS.map((domain, i) => {
    const angle = (2 * Math.PI * i) / DOMAINS.length;
    const score = (scores[domain.key] ?? 0) / 100;
    const r = MAX_RADIUS * score * animProgress;
    return polarToCartesian(angle, r);
  });
}

function pointsToString(points: { x: number; y: number }[]) {
  return points.map((p) => `${p.x},${p.y}`).join(" ");
}

interface DomainRadarProps {
  modelsData?: ModelsResponse | null;
  isLoading?: boolean;
}

/**
 * Domain radar built from REAL per-category scores (modelsData.models[].
 * categoryScores, computed from recorded evaluation results). No hardcoded
 * fictional scores — audited and corrected on 2026-12-09.
 */
export function DomainRadar({ modelsData, isLoading }: DomainRadarProps) {
  const rankedModels = useMemo(() => modelsData?.models ?? [], [modelsData]);

  const [primaryIdx, setPrimaryIdx] = useState(0);
  const [compareIdx, setCompareIdx] = useState<number | null>(null);
  const [highlightDomain, setHighlightDomain] = useState<string | null>(null);
  const [animProgress, setAnimProgress] = useState(0);

  const primaryModel = rankedModels[primaryIdx] ?? null;
  const compareModel = compareIdx != null ? rankedModels[compareIdx] ?? null : null;

  const primaryScores = primaryModel?.categoryScores ?? {};
  const compareScores = compareModel?.categoryScores ?? null;

  const primaryPoints = useMemo(
    () => getPolygonPoints(primaryScores, animProgress),
    [primaryScores, animProgress]
  );
  const comparePoints = useMemo(
    () => (compareScores ? getPolygonPoints(compareScores, animProgress) : null),
    [compareScores, animProgress]
  );

  // Animate on mount
  const handleEnter = () => {
    let start: number | null = null;
    const duration = 800;
    function step(ts: number) {
      if (!start) start = ts;
      const elapsed = ts - start;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out cubic
      setAnimProgress(1 - Math.pow(1 - progress, 3));
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  };

  const primaryColor = MODEL_COLORS[primaryIdx % MODEL_COLORS.length];
  const compareColor =
    compareIdx != null ? MODEL_COLORS[compareIdx % MODEL_COLORS.length] : null;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 py-12">
        <div className="shimmer-premium glass-card rounded-2xl w-full max-w-2xl h-64" />
      </div>
    );
  }

  if (rankedModels.length === 0) return null;

  return (
    <section className="relative py-12 md:py-16">
      <div className="absolute inset-0 dot-pattern-bg" />
      <div className="container mx-auto px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-8"
        >
          <h2 className="text-xl font-bold md:text-2xl font-sans">
            Domain Radar
          </h2>
          <p className="text-sm text-[#8b8b9e] mt-1">
            Real category scores across the 5 Indian domains
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          onViewportEnter={handleEnter}
          transition={{ duration: 0.5 }}
          className="glass-card glass-surface noise-texture p-6 rounded-2xl max-w-3xl mx-auto"
        >
          {/* Model selectors */}
          <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#8b8b9e]">Primary:</span>
              <select
                value={primaryIdx}
                onChange={(e) => {
                  setPrimaryIdx(Number(e.target.value));
                  if (compareIdx === Number(e.target.value)) setCompareIdx(null);
                }}
                className="glass-card rounded-lg px-3 py-1.5 text-sm text-[#f5f5f7] border border-[rgba(255,255,255,0.1)] bg-transparent outline-none focus:border-[#f59e0b]"
              >
                {rankedModels.map((m, i) => (
                  <option key={m.id} value={i} className="bg-[#111118] text-[#f5f5f7]">
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#8b8b9e]">Compare:</span>
              <select
                value={compareIdx ?? ""}
                onChange={(e) =>
                  setCompareIdx(e.target.value === "" ? null : Number(e.target.value))
                }
                className="glass-card rounded-lg px-3 py-1.5 text-sm text-[#f5f5f7] border border-[rgba(255,255,255,0.1)] bg-transparent outline-none focus:border-[#10b981]"
              >
                <option value="" className="bg-[#111118] text-[#f5f5f7]">
                  None
                </option>
                {rankedModels
                  .map((m, i) => ({ m, i }))
                  .filter(({ i }) => i !== primaryIdx)
                  .map(({ m, i }) => (
                    <option key={m.id} value={i} className="bg-[#111118] text-[#f5f5f7]">
                      {m.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {/* SVG Radar Chart */}
          <div className="flex justify-center">
            <svg
              width={SIZE}
              height={SIZE}
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              className="overflow-visible"
            >
              <defs>
                <radialGradient id="radarGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="rgba(245,158,11,0.04)" />
                  <stop offset="100%" stopColor="transparent" />
                </radialGradient>
              </defs>

              {/* Background glow */}
              <circle cx={CENTER} cy={CENTER} r={MAX_RADIUS} fill="url(#radarGlow)" />

              {/* Grid rings */}
              {[0.2, 0.4, 0.6, 0.8, 1.0].map((scale) => (
                <circle
                  key={scale}
                  cx={CENTER}
                  cy={CENTER}
                  r={MAX_RADIUS * scale}
                  fill="none"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth={1}
                />
              ))}

              {/* Axis lines & labels */}
              {DOMAINS.map((domain, i) => {
                const angle = (2 * Math.PI * i) / DOMAINS.length;
                const end = polarToCartesian(angle, MAX_RADIUS);
                const labelPos = polarToCartesian(angle, MAX_RADIUS + 22);
                const isHighlighted = highlightDomain === domain.key;

                return (
                  <g key={domain.key}>
                    <line
                      x1={CENTER}
                      y1={CENTER}
                      x2={end.x}
                      y2={end.y}
                      stroke={isHighlighted ? "rgba(245,158,11,0.4)" : "rgba(255,255,255,0.08)"}
                      strokeWidth={isHighlighted ? 1.5 : 1}
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="text-[10px] fill-[#8b8b9e] select-none"
                      style={{ fontSize: 10 }}
                    >
                      {domain.icon} {domain.label}
                    </text>
                  </g>
                );
              })}

              {/* Compare polygon (behind primary) */}
              {comparePoints && compareModel && compareColor && (
                <motion.polygon
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.4 }}
                  points={pointsToString(comparePoints)}
                  fill={compareColor.fill}
                  stroke={compareColor.stroke}
                  strokeWidth={1.5}
                  strokeDasharray="4 2"
                />
              )}

              {/* Primary polygon */}
              <polygon
                points={pointsToString(primaryPoints)}
                fill={primaryColor.fill}
                stroke={primaryColor.stroke}
                strokeWidth={2}
                className="radar-polygon-animate"
              />

              {/* Vertex dots & scores */}
              {DOMAINS.map((domain, i) => {
                const pt = primaryPoints[i];
                const score = primaryScores[domain.key];
                const isHighlighted = highlightDomain === domain.key;

                return (
                  <g
                    key={`dot-${domain.key}`}
                    onClick={() =>
                      setHighlightDomain(highlightDomain === domain.key ? null : domain.key)
                    }
                    style={{ cursor: "pointer" }}
                  >
                    {/* Dot */}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHighlighted ? 5 : 3.5}
                      fill={primaryColor.dot}
                      stroke="rgba(10,10,15,0.8)"
                      strokeWidth={1.5}
                      className="transition-all duration-200"
                    />
                    {/* Score label */}
                    <text
                      x={pt.x}
                      y={pt.y - 10}
                      textAnchor="middle"
                      dominantBaseline="central"
                      className={`select-none transition-all duration-200 ${
                        isHighlighted ? "fill-[#f59e0b] font-bold" : "fill-[#c8c8d4]"
                      }`}
                      style={{ fontSize: isHighlighted ? 11 : 9 }}
                    >
                      {score != null ? Math.round(score) : "—"}
                    </text>
                  </g>
                );
              })}

              {/* Compare dots */}
              {comparePoints &&
                compareModel &&
                compareColor &&
                DOMAINS.map((domain, i) => {
                  const pt = comparePoints[i];
                  const score = compareScores?.[domain.key];
                  return (
                    <g key={`cmp-dot-${domain.key}`}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={2.5}
                        fill={compareColor.dot}
                        stroke="rgba(10,10,15,0.8)"
                        strokeWidth={1}
                      />
                      <text
                        x={pt.x}
                        y={pt.y + 12}
                        textAnchor="middle"
                        dominantBaseline="central"
                        className="select-none fill-[#8b8b9e]"
                        style={{ fontSize: 8 }}
                      >
                        {score != null ? Math.round(score) : "—"}
                      </text>
                    </g>
                  );
                })}
            </svg>
          </div>

          {/* Domain highlight detail */}
          <AnimatePresence>
            {highlightDomain && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: "auto" }}
                transition={{ duration: 0.2 }}
                className="mt-4 overflow-hidden"
              >
                <div className="glass-card rounded-xl p-4 text-center">
                  <div className="text-lg mb-1">
                    {DOMAINS.find((d) => d.key === highlightDomain)?.icon}{" "}
                    <span className="text-sm font-semibold text-[#f5f5f7]">
                      {DOMAINS.find((d) => d.key === highlightDomain)?.label}
                    </span>
                  </div>
                  <div className="flex items-center justify-center gap-6 text-sm">
                    <span className="text-[#f59e0b] font-medium">
                      {primaryModel?.name}: {primaryScores[highlightDomain] != null ? Math.round(primaryScores[highlightDomain]) : "—"}
                    </span>
                    {compareModel && compareScores && (
                      <span className="text-[#10b981] font-medium">
                        {compareModel.name}: {compareScores[highlightDomain] != null ? Math.round(compareScores[highlightDomain]) : "—"}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#8b8b9e] mt-2">
                    Click a vertex again to deselect
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-center gap-4 mt-4">
            <div className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: primaryColor.dot }}
              />
              <span className="text-xs text-[#8b8b9e]">{primaryModel?.name}</span>
            </div>
            {compareModel && compareColor && (
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full border border-dashed"
                  style={{
                    borderColor: compareColor.stroke,
                    backgroundColor: "transparent",
                  }}
                />
                <span className="text-xs text-[#8b8b9e]">{compareModel.name}</span>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}