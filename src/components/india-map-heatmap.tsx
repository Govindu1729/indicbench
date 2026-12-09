"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Building2, Landmark, MapPin, Users, TrendingUp } from "lucide-react";
import mapData from "@/data/india-states.json";

/**
 * India AI Landscape — real state boundaries (geoBoundaries ADM1,
 * CC BY 2.5 India) rendered as an animated "rising" map.
 *
 * Each state rises from the ground on load; the extrusion depth (the
 * darker side wall under the top face) is proportional to the number of
 * AI startups in that state, so the map literally lifts with the AI boom.
 *
 * Honesty note: startup/research counts are illustrative industry
 * estimates compiled from public reporting (NASSCOM, startup India
 * ecosystem reports) — not live API data. They are labeled as such in
 * the UI.
 */

interface StateMeta {
  startups: number;
  aiScore: number;
  researchLabs: number;
  policyScore: number;
  keyCity: string;
  note: string;
}

/** Keyed by the state names in src/data/india-states.json */
const STATE_META: Record<string, StateMeta> = {
  "Jammu & Kashmir": { startups: 5, aiScore: 32, researchLabs: 2, policyScore: 40, keyCity: "Srinagar", note: "Emerging hub — SKUAWT & university AI labs growing" },
  Punjab: { startups: 50, aiScore: 70, researchLabs: 8, policyScore: 65, keyCity: "Chandigarh", note: "Agri-tech AI focus (Punjab Agricultural University ties)" },
  "Himachal Pradesh": { startups: 10, aiScore: 40, researchLabs: 3, policyScore: 45, keyCity: "Shimla", note: "IIT Mandi research seedlings" },
  "Uttarakhand": { startups: 15, aiScore: 45, researchLabs: 4, policyScore: 50, keyCity: "Dehradun", note: "IIIT-alumni startups, EdTech cluster" },
  Haryana: { startups: 80, aiScore: 75, researchLabs: 10, policyScore: 70, keyCity: "Gurugram", note: "Gurugram — India's densest AI startup corridor" },
  Delhi: { startups: 300, aiScore: 88, researchLabs: 25, policyScore: 85, keyCity: "New Delhi", note: "Policy + startup capital; Niti Aogand AI taskforce" },
  Chandigarh: { startups: 12, aiScore: 55, researchLabs: 3, policyScore: 50, keyCity: "Chandigarh", note: "Panjab University AI research wing" },
  "Uttar Pradesh": { startups: 85, aiScore: 60, researchLabs: 12, policyScore: 55, keyCity: "Noida-Lucknow", note: "Noida corridor + AIIMS health-AI pilots" },
  Rajasthan: { startups: 45, aiScore: 55, researchLabs: 6, policyScore: 55, keyCity: "Jaipur", note: "MNIT AI labs; fintech experiments" },
  "Madhya Pradesh": { startups: 30, aiScore: 42, researchLabs: 5, policyScore: 45, keyCity: "Bhopal-Indore", note: "IIT Indore incubations" },
  Chhattisgarh: { startups: 12, aiScore: 35, researchLabs: 3, policyScore: 40, keyCity: "Raipur", note: "Early-stage ecosystem" },
  Gujarat: { startups: 120, aiScore: 76, researchLabs: 15, policyScore: 72, keyCity: "Ahmedabad", note: "GIFT City fintech-AI + GSDC incubator" },
  "Dadra and Nagar Haveli and Daman and Diu": { startups: 3, aiScore: 30, researchLabs: 1, policyScore: 35, keyCity: "Silvassa", note: "Industrial corridor AI adoption" },
  Maharashtra: { startups: 340, aiScore: 92, researchLabs: 40, policyScore: 88, keyCity: "Mumbai-Pune", note: "Largest AI startup pool — Mumbai-Pune-Bengaluru axis" },
  Goa: { startups: 8, aiScore: 62, researchLabs: 2, policyScore: 60, keyCity: "Panaji", note: "Tourism-tech & marine AI niche" },
  Bihar: { startups: 15, aiScore: 38, researchLabs: 3, policyScore: 35, keyCity: "Patna", note: "Govt. digitization driving demand" },
  Jharkhand: { startups: 18, aiScore: 40, researchLabs: 4, policyScore: 42, keyCity: "Ranchi", note: "Mining-AI (safety & logistics) pilots" },
  Odisha: { startups: 25, aiScore: 45, researchLabs: 5, policyScore: 48, keyCity: "Bhubaneswar", note: "Rourkela-IIT smart-city AI" },
  "West Bengal": { startups: 90, aiScore: 72, researchLabs: 18, policyScore: 68, keyCity: "Kolkata", note: "IIT Kharagpur E-Cell startups; TCS innovation hub" },
  Sikkim: { startups: 2, aiScore: 28, researchLabs: 1, policyScore: 30, keyCity: "Gangtok", note: "Nascent" },
  "Arunachal Pradesh": { startups: 3, aiScore: 25, researchLabs: 1, policyScore: 28, keyCity: "Itanagar", note: "Nascent" },
  Assam: { startups: 10, aiScore: 35, researchLabs: 3, policyScore: 38, keyCity: "Guwahati", note: "IIT Guwahati incubations; tea-AI" },
  Nagaland: { startups: 2, aiScore: 22, researchLabs: 1, policyScore: 25, keyCity: "Kohima", note: "Nascent" },
  Manipur: { startups: 3, aiScore: 25, researchLabs: 1, policyScore: 28, keyCity: "Imphal", note: "Nascent" },
  Mizoram: { startups: 2, aiScore: 22, researchLabs: 1, policyScore: 25, keyCity: "Aizawl", note: "Nascent" },
  Meghalaya: { startups: 3, aiScore: 28, researchLabs: 1, policyScore: 30, keyCity: "Shillong", note: "NIDM research ties" },
  Tripura: { startups: 4, aiScore: 30, researchLabs: 1, policyScore: 32, keyCity: "Agartala", note: "Nascent" },
  "Andhra Pradesh": { startups: 55, aiScore: 65, researchLabs: 8, policyScore: 60, keyCity: "Visakhapatnam", note: "IoT/health-tech AI; Sriharikota deep-tech push" },
  Telangana: { startups: 180, aiScore: 82, researchLabs: 20, policyScore: 80, keyCity: "Hyderabad", note: "Hyderabad — T-Hub, Pharma-AI & GenAI labs" },
  Karnataka: { startups: 450, aiScore: 89, researchLabs: 35, policyScore: 85, keyCity: "Bengaluru", note: "India's AI capital — ~40% of AI startups" },
  "Tamil Nadu": { startups: 200, aiScore: 85, researchLabs: 22, policyScore: 78, keyCity: "Chennai", note: "SaaS-AI belt; IIT Madras Incubation Cell" },
  Kerala: { startups: 60, aiScore: 78, researchLabs: 10, policyScore: 75, keyCity: "Kochi-Thiruvananthapuram", note: "Startup Mission Kerala; IISER/IIIT-H ties" },
  Puducherry: { startups: 5, aiScore: 45, researchLabs: 2, policyScore: 42, keyCity: "Puducherry", note: "IIT-Pudy research seedlings" },
  Ladakh: { startups: 1, aiScore: 20, researchLabs: 1, policyScore: 25, keyCity: "Leh", note: "Nascent — astrophysics-adjacent" },
};

interface MapState {
  name: string;
  paths: string[];
  meta: StateMeta;
  depth: number; // extrusion depth in viewBox units
}

const MAX_STARTUPS = Math.max(
  ...Object.values(STATE_META).map((s) => s.startups)
);
const MAX_DEPTH = 26;

function getHeatColor(score: number): string {
  if (score >= 85) return "#10b981";
  if (score >= 75) return "#34d399";
  if (score >= 65) return "#f59e0b";
  if (score >= 50) return "#fbbf24";
  if (score >= 40) return "#f97316";
  return "#78716c";
}

function getHeatLabel(score: number): string {
  if (score >= 85) return "Leading";
  if (score >= 75) return "Strong";
  if (score >= 65) return "Growing";
  if (score >= 50) return "Emerging";
  if (score >= 40) return "Early";
  return "Nascent";
}

function formatCount(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

export function IndiaMapHeatmap() {
  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const states: MapState[] = useMemo(() => {
    return mapData.states
      .map((s) => {
        const meta = STATE_META[s.name];
        if (!meta) return null;
        const depth = Math.max(
          2,
          Math.round((meta.startups / MAX_STARTUPS) * MAX_DEPTH)
        );
        return { name: s.name, paths: s.paths, meta, depth };
      })
      .filter((s): s is MapState => s !== null);
  }, []);

  const totalStartups = states.reduce((sum, s) => sum + s.meta.startups, 0);
  const totalLabs = states.reduce((sum, s) => sum + s.meta.researchLabs, 0);

  const topStates = useMemo(
    () => [...states].sort((a, b) => b.meta.startups - a.meta.startups).slice(0, 6),
    [states]
  );

  const active =
    states.find((s) => s.name === selected) ??
    states.find((s) => s.name === hovered) ??
    null;

  return (
    <section className="relative py-12 md:py-16 overflow-hidden">
      <div className="absolute inset-0 dot-pattern-bg-saffron" />
      <div className="container mx-auto px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-8"
        >
          <h2 className="text-xl sm:text-2xl font-bold md:text-3xl font-sans">
            India AI Landscape
          </h2>
          <p className="text-xs sm:text-sm text-[#8b8b9e] mt-1.5 max-w-xl mx-auto">
            {states.length} states · {formatCount(totalStartups)}+ AI startups ·{" "}
            {formatCount(totalLabs)} research labs. States rise with their
            startup counts — extrusion depth is proportional to ecosystem
            size.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="glass-card glass-surface p-4 sm:p-6 rounded-2xl max-w-6xl mx-auto"
        >
          <div className="flex flex-col lg:flex-row gap-5 lg:gap-8">
            {/* ===== Map ===== */}
            <div className="flex-1 min-w-0">
              <svg
                viewBox={mapData.viewBox}
                className="w-full h-auto select-none"
                role="img"
                aria-label="Map of India showing AI startup density by state"
              >
                <defs>
                  <linearGradient id="india-top-face" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgba(255,255,255,0.06)" />
                    <stop offset="100%" stopColor="rgba(255,255,255,0.01)" />
                  </linearGradient>
                </defs>

                {states.map((s, i) => {
                  const isActive = hovered === s.name || selected === s.name;
                  const color = getHeatColor(s.meta.aiScore);
                  const delay = 0.15 + i * 0.03; // staggered rise

                  return (
                    <motion.g
                      key={s.name}
                      initial={{ y: 90, opacity: 0 }}
                      whileInView={{ y: 0, opacity: 1 }}
                      viewport={{ once: true }}
                      transition={{
                        duration: 0.9,
                        delay,
                        type: "spring",
                        stiffness: 60,
                        damping: 14,
                      }}
                      onMouseEnter={() => setHovered(s.name)}
                      onMouseLeave={() => setHovered(null)}
                      onClick={() =>
                        setSelected(selected === s.name ? null : s.name)
                      }
                      className="cursor-pointer"
                      style={{ transformBox: "fill-box" }}
                    >
                      {/* Extrusion side wall (depth ∝ startups) — drawn
                          below the top face, offset downward */}
                      <g transform={`translate(0 ${s.depth})`}>
                        {s.paths.map((d, pi) => (
                          <path
                            key={`side-${pi}`}
                            d={d}
                            fill={color}
                            fillOpacity={isActive ? 0.42 : 0.28}
                            stroke="none"
                          />
                        ))}
                      </g>

                      {/* Top face */}
                      {s.paths.map((d, pi) => (
                        <path
                          key={`top-${pi}`}
                          d={d}
                          fill={isActive ? color : "url(#india-top-face)"}
                          fillOpacity={isActive ? 0.55 : undefined}
                          stroke={color}
                          strokeWidth={isActive ? 1.6 : 0.9}
                          strokeOpacity={isActive ? 1 : 0.55}
                          style={{
                            transition: "fill-opacity 150ms, stroke-width 150ms",
                          }}
                        />
                      ))}
                    </motion.g>
                  );
                })}
              </svg>

              {/* Legend */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[10px] text-[#8b8b9e]">
                <span className="uppercase tracking-wider text-[#55556a]">
                  AI maturity:
                </span>
                {[
                  ["Leading", "#10b981"],
                  ["Strong", "#34d399"],
                  ["Growing", "#f59e0b"],
                  ["Emerging", "#fbbf24"],
                  ["Early", "#f97316"],
                  ["Nascent", "#78716c"],
                ].map(([label, color]) => (
                  <span key={label} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-sm inline-block"
                      style={{ backgroundColor: color }}
                    />
                    {label}
                  </span>
                ))}
              </div>
            </div>

            {/* ===== Detail panel ===== */}
            <div className="lg:w-72 shrink-0">
              {active ? (
                <motion.div
                  key={active.name}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-xl border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.02)] p-4"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-sm font-bold">{active.name}</h3>
                    <span
                      className="text-[9px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap"
                      style={{
                        color: getHeatColor(active.meta.aiScore),
                        backgroundColor: `${getHeatColor(active.meta.aiScore)}1a`,
                      }}
                    >
                      {getHeatLabel(active.meta.aiScore)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8b8b9e] mb-3 flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 shrink-0" />
                    {active.meta.keyCity}
                  </p>
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    <div className="rounded-lg bg-[rgba(255,255,255,0.03)] p-2 text-center">
                      <Building2 className="w-3.5 h-3.5 mx-auto mb-1 text-[#f59e0b]" />
                      <div className="text-sm font-bold">{active.meta.startups}+</div>
                      <div className="text-[9px] text-[#55556a]">AI startups</div>
                    </div>
                    <div className="rounded-lg bg-[rgba(255,255,255,0.03)] p-2 text-center">
                      <Landmark className="w-3.5 h-3.5 mx-auto mb-1 text-[#10b981]" />
                      <div className="text-sm font-bold">{active.meta.researchLabs}</div>
                      <div className="text-[9px] text-[#55556a]">Research labs</div>
                    </div>
                    <div className="rounded-lg bg-[rgba(255,255,255,0.03)] p-2 text-center">
                      <TrendingUp className="w-3.5 h-3.5 mx-auto mb-1 text-[#60a5fa]" />
                      <div className="text-sm font-bold">{active.meta.aiScore}</div>
                      <div className="text-[9px] text-[#55556a]">AI score</div>
                    </div>
                  </div>
                  <p className="text-[10px] text-[#8b8b9e] leading-relaxed">
                    {active.meta.note}
                  </p>
                </motion.div>
              ) : (
                <div className="rounded-xl border border-dashed border-[rgba(255,255,255,0.08)] p-4">
                  <p className="text-[11px] text-[#55556a] mb-3">
                    Hover or tap a state for details.
                  </p>
                  <div className="text-[10px] uppercase tracking-wider text-[#55556a] mb-2">
                    Top states by AI startups
                  </div>
                  <ul className="space-y-1.5">
                    {topStates.map((s, i) => (
                      <li key={s.name} className="flex items-center gap-2 text-[11px]">
                        <span className="w-4 text-right text-[#55556a]">{i + 1}</span>
                        <span className="flex-1 truncate">{s.name}</span>
                        <span
                          className="font-semibold"
                          style={{ color: getHeatColor(s.meta.aiScore) }}
                        >
                          {s.meta.startups}+
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Ecosystem totals */}
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-[rgba(245,158,11,0.06)] border border-[rgba(245,158,11,0.15)] p-2.5 text-center">
                  <div className="text-base font-bold text-[#f59e0b]">
                    {formatCount(totalStartups)}+
                  </div>
                  <div className="text-[9px] text-[#8b8b9e]">AI startups</div>
                </div>
                <div className="rounded-lg bg-[rgba(16,185,129,0.06)] border border-[rgba(16,185,129,0.15)] p-2.5 text-center">
                  <div className="text-base font-bold text-[#10b981]">
                    {formatCount(totalLabs)}
                  </div>
                  <div className="text-[9px] text-[#8b8b9e]">Research labs</div>
                </div>
                <div className="rounded-lg bg-[rgba(96,165,250,0.06)] border border-[rgba(96,165,250,0.15)] p-2.5 text-center">
                  <div className="text-base font-bold text-[#60a5fa]">
                    {states.length}
                  </div>
                  <div className="text-[9px] text-[#8b8b9e]">States/UTs</div>
                </div>
              </div>
            </div>
          </div>

          <p className="mt-4 text-[9px] text-[#55556a] text-center">
            Boundaries: geoBoundaries (CC BY 2.5 India). Startup & research
            counts are illustrative estimates from public ecosystem reporting,
            not live data.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
