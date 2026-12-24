import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  Scale,
  HeartPulse,
  Landmark,
  Languages,
  GraduationCap,
  ShieldCheck,
  FlaskConical,
  Database,
  Eye,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Methodology — IndicBench",
  description:
    "How IndicBench evaluates LLMs on India-specific tasks: benchmark design, grading, provenance, and the honest-data policy. Built at IIT Gandhinagar.",
  openGraph: {
    title: "Methodology — IndicBench",
    description:
      "Benchmark design, grading methodology, and the honest-data policy behind IndicBench.",
    url: "https://indicbench.iitgn.ac.in/methodology",
  },
};

const DOMAINS = [
  {
    icon: Scale,
    name: "Indian Legal Reasoning",
    color: "#e67e22",
    benchmarks: [
      "IPC Section Reasoning",
      "Constitutional Law QA",
      "GST Compliance Checker",
      "Indian Contract Drafting",
    ],
    note: "Grounded in the IPC, Constitution, Contract Act 1872, and GST rate schedules — not translated American legal tests.",
  },
  {
    icon: HeartPulse,
    name: "Indian Healthcare AI",
    color: "#e74c3c",
    benchmarks: [
      "Ayushman Bharat Comprehension",
      "Indian Pharmacopeia",
      "Rural Healthcare Triage",
    ],
    note: "Scheme eligibility, drug/dosage standards per the Indian Pharmacopeia, and triage in rural care settings.",
  },
  {
    icon: Landmark,
    name: "Indian Fintech & BFSI",
    color: "#27ae60",
    benchmarks: [
      "UPI Transaction Reasoning",
      "RBI Regulatory Compliance",
      "Indian Tax Computation",
      "Credit Scoring India",
    ],
    note: "Anomaly detection in UPI flows, compliance against RBI circulars, old vs new tax regime math, CIBIL-style scoring.",
  },
  {
    icon: Languages,
    name: "Vernacular Language AI",
    color: "#8e44ad",
    benchmarks: [
      "Hindi Logical Reasoning",
      "Hinglish Code-Mixed QA",
      "Tamil & Bengali Reasoning",
    ],
    note: "Reasoning in pure Hindi, code-mixed Hinglish as actually typed, and Dravidian + Indo-Aryan scripts.",
  },
  {
    icon: GraduationCap,
    name: "Indian Education & Skilling",
    color: "#2980b9",
    benchmarks: [
      "NEP 2020 Comprehension",
      "JEE/NEET Style Reasoning",
      "CBSE Curriculum QA",
    ],
    note: "Policy literacy and competitive-exam problem solving in Indian formats.",
  },
];

const PRINCIPLES = [
  {
    icon: ShieldCheck,
    title: "Honest data, always",
    body: "Every score on IndicBench carries a provenance string. Seed baselines are labeled as estimates, live runs are labeled as measured. When no inference provider is configured, the platform reports \"unavailable\" — it never fabricates a score to fill a gap.",
  },
  {
    icon: FlaskConical,
    title: "Real inference, real grading",
    body: "Live evaluation runs actual model inference against benchmark questions and grades answers with an LLM-as-a-judge pass, falling back to normalized matching only when no judge is available. Per-question latency and token usage are recorded.",
  },
  {
    icon: Database,
    title: "Questions grounded in Indian institutions",
    body: "Benchmarks reference the IPC, RBI circulars, GST schedules, Ayushman Bharat, NEP 2020, and Indian Pharmacopeia standards — the instruments that actually govern life in India, not adapted versions of US-centric tests.",
  },
  {
    icon: Eye,
    title: "Reproducible and inspectable",
    body: "Sample questions are public. The evaluation harness is open source. Community submissions are reviewed before entering the benchmark set. Every result is traceable to a run.",
  },
];

export default function MethodologyPage() {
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
          <h1 className="text-3xl md:text-4xl font-bold text-[#f5f5f7]">
            Methodology
          </h1>
          <p className="mt-3 max-w-2xl text-sm md:text-base text-[#8b8b9e]">
            How IndicBench evaluates large language models on India-specific
            tasks — what we measure, how we grade, and why you can trust the
            numbers.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-10 max-w-4xl">
        {/* Principles */}
        <section className="mb-12">
          <h2 className="text-lg font-semibold text-[#f5f5f7] mb-5">
            Core principles
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {PRINCIPLES.map((p) => (
              <div
                key={p.title}
                className="glass-card p-5 rounded-xl border border-[rgba(255,255,255,0.06)]"
              >
                <div className="flex items-center gap-2.5 mb-2.5">
                  <p.icon className="h-4.5 w-4.5 text-[#f59e0b]" />
                  <h3 className="text-sm font-semibold text-[#f5f5f7]">
                    {p.title}
                  </h3>
                </div>
                <p className="text-xs md:text-sm leading-relaxed text-[#8b8b9e]">
                  {p.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Domains */}
        <section className="mb-12">
          <h2 className="text-lg font-semibold text-[#f5f5f7] mb-5">
            The five domains
          </h2>
          <div className="space-y-4">
            {DOMAINS.map((d) => (
              <div
                key={d.name}
                className="glass-card p-5 rounded-xl border border-[rgba(255,255,255,0.06)]"
              >
                <div className="flex items-center gap-2.5 mb-2">
                  <d.icon className="h-4.5 w-4.5" style={{ color: d.color }} />
                  <h3 className="text-sm font-semibold text-[#f5f5f7]">
                    {d.name}
                  </h3>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {d.benchmarks.map((b) => (
                    <span
                      key={b}
                      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-medium bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.08)] text-[#8b8b9e]"
                    >
                      {b}
                    </span>
                  ))}
                </div>
                <p className="text-xs md:text-sm leading-relaxed text-[#8b8b9e]">
                  {d.note}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Scoring */}
        <section className="mb-12">
          <h2 className="text-lg font-semibold text-[#f5f5f7] mb-5">
            How scoring works
          </h2>
          <div className="glass-card p-5 rounded-xl border border-[rgba(255,255,255,0.06)] space-y-4 text-xs md:text-sm leading-relaxed text-[#8b8b9e]">
            <p>
              <span className="text-[#f5f5f7] font-medium">Per-benchmark score:</span>{" "}
              each question is answered by the evaluated model and graded
              against a reference answer. The benchmark score is the percentage
              of questions graded correct.
            </p>
            <p>
              <span className="text-[#f5f5f7] font-medium">Overall ranking:</span>{" "}
              a model&apos;s overall score is the mean of its per-benchmark
              scores. Category scores are means within each domain. Models with
              no results are shown with a zero score rather than being hidden.
            </p>
            <p>
              <span className="text-[#f5f5f7] font-medium">Community Elo:</span>{" "}
              head-to-head votes between models feed an Elo-style rating
              (LMSys Chatbot Arena method, K=32, base 1200). Votes are deduplicated
              by IP hash — raw IPs are never stored.
            </p>
            <p>
              <span className="text-[#f5f5f7] font-medium">Provenance:</span>{" "}
              every evaluation result records its source — whether it is a seed
              baseline, a capability estimate, or a live evaluation run — so no
              number on the leaderboard is ever anonymous.
            </p>
          </div>
        </section>

        {/* CTA */}
        <section className="glass-card p-6 rounded-xl border border-[rgba(245,158,11,0.15)] text-center">
          <h2 className="text-base font-semibold text-[#f5f5f7] mb-2">
            Spot a flaw? Tell us.
          </h2>
          <p className="text-xs md:text-sm text-[#8b8b9e] mb-4 max-w-xl mx-auto">
            Benchmarks are only as good as the people who stress-test them. If
            you find a flawed question, a missing domain, or a model that scored
            unfairly, open an issue on GitHub or email us.
          </p>
          <div className="flex items-center justify-center gap-3">
            <a
              href="https://github.com/Govindu1729/indicbench/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-[#f59e0b] text-black hover:bg-[#fbbf24] transition-colors"
            >
              Open an issue
            </a>
            <a
              href="mailto:indicbench@iitgn.ac.in"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium border border-[rgba(255,255,255,0.12)] text-[#8b8b9e] hover:text-[#f5f5f7] hover:border-[rgba(255,255,255,0.2)] transition-colors"
            >
              Email the team
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}