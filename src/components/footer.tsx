"use client";

import { useState } from "react";
import {
  Github,
  Mail,
  BookOpen,
  Heart,
  Terminal,
  ArrowUp,
  Database,
  Cpu,
  FileCheck,
  HelpCircle,
  ChevronDown,
} from "lucide-react";
import { AnimatedCounter } from "@/components/shared-ui";

const TECH_STACK = [
  "Next.js",
  "Prisma",
  "Recharts",
  "Framer Motion",
  "Tailwind CSS",
];

const FOOTER_SECTIONS = [
  {
    title: "Platform",
    links: [
      { label: "Leaderboard", href: "#leaderboard" },
      { label: "Benchmarks", href: "#benchmarks" },
      { label: "Evaluate", href: "#evaluate" },
      { label: "About", href: "#about" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Methodology", href: "/methodology" },
      { label: "API Docs", href: "/docs/openapi.yaml" },
      { label: "Model Pages", href: "/models/gpt-4o" },
    ],
  },
  {
    title: "Community",
    links: [
      { label: "GitHub", href: "https://github.com/Govindu1729/indicbench" },
      { label: "Contact", href: "mailto:indicbench@iitgn.ac.in" },
      { label: "IIT Gandhinagar", href: "https://www.iitgn.ac.in" },
    ],
  },
];

const GITHUB_URL = "https://github.com/Govindu1729/indicbench";

function CollapsibleSection({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="md:hidden">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full py-2 text-sm font-medium text-[#f5f5f7] hover:text-[#f59e0b] transition-colors"
      >
        {title}
        <ChevronDown className={`h-4 w-4 text-[#55556a] transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      <div className={`overflow-hidden transition-all duration-300 ${open ? "max-h-40 opacity-100" : "max-h-0 opacity-0"}`}>
        <div className="flex flex-col gap-1.5 pb-3 pl-2">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="text-xs text-[#8b8b9e] hover:text-[#f59e0b] transition-colors"
            >
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

interface FooterProps {
  stats?: {
    models?: number;
    benchmarks?: number;
    evaluations?: number;
    questions?: number;
  } | null;
}

export function Footer({ stats }: FooterProps) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Footer stats mirror the live catalog so they never disagree with the hero.
  const STATS = [
    { icon: Cpu, label: "Models", value: stats?.models ?? 0, color: "#f59e0b" },
    { icon: Database, label: "Benchmarks", value: stats?.benchmarks ?? 0, color: "#10b981" },
    { icon: FileCheck, label: "Evaluations", value: stats?.evaluations ?? 0, color: "#60a5fa" },
    { icon: HelpCircle, label: "Questions", value: stats?.questions ?? 0, color: "#a78bfa" },
  ];

  return (
    <footer className="mt-auto relative">
      {/* Restrained top accent — single thin saffron→green line, no animated wave */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-[rgba(245,158,11,0.35)] to-transparent" aria-hidden="true" />

      <div className="border-t border-[rgba(255,255,255,0.05)] bg-[rgba(10,10,15,0.6)]">
        <div className="container mx-auto px-4">
          {/* Stats Summary Row */}
          <div className="py-5 border-b border-[rgba(255,255,255,0.04)]">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {STATS.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${stat.color}10`,
                        border: `1px solid ${stat.color}20`,
                      }}
                    >
                      <Icon className="h-4 w-4" style={{ color: stat.color }} />
                    </div>
                    <div>
                      <div className="text-lg font-bold text-[#f5f5f7]">
                        <AnimatedCounter target={stat.value} />
                      </div>
                      <div className="text-[10px] text-[#55556a] uppercase tracking-wider">
                        {stat.label}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Navigation grid (desktop) / collapsible (mobile) */}
          <div className="py-6 border-b border-[rgba(255,255,255,0.04)]">
            {/* Desktop: 3-column nav */}
            <div className="hidden md:grid md:grid-cols-3 gap-8">
              {FOOTER_SECTIONS.map((section) => (
                <div key={section.title}>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#8b8b9e] mb-3">
                    {section.title}
                  </h4>
                  <div className="flex flex-col gap-2">
                    {section.links.map((link) => (
                      <a
                        key={link.label}
                        href={link.href}
                        target={link.href.startsWith("http") ? "_blank" : undefined}
                        rel={link.href.startsWith("http") ? "noopener noreferrer" : undefined}
                        className="text-sm text-[#55556a] hover:text-[#f59e0b] transition-colors"
                      >
                        {link.label}
                      </a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            {/* Mobile: collapsible sections */}
            <div className="md:hidden">
              {FOOTER_SECTIONS.map((section) => (
                <CollapsibleSection key={section.title} title={section.title} links={section.links} />
              ))}
            </div>
          </div>

          {/* Upper section: brand + social links */}
          <div className="flex flex-col md:flex-row items-center justify-between py-6 gap-4">
            <div className="flex items-center gap-3">
              <span className="text-lg font-sans font-bold text-gradient-saffron">
                IndicBench
              </span>
              <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium bg-[rgba(245,158,11,0.08)] border border-[rgba(245,158,11,0.2)] text-[#f59e0b]">
                v2.1
              </span>
              {/* Made in India badge — static, no pulse */}
              <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium bg-[rgba(16,185,129,0.08)] border border-[rgba(16,185,129,0.15)] text-[#10b981]">
                Made in India
              </span>
            </div>

            <div className="flex items-center gap-5">
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-[#55556a] hover:text-[#f59e0b] transition-colors"
              >
                <Github className="h-3.5 w-3.5" />
                GitHub
              </a>
              <a
                href="/methodology"
                className="inline-flex items-center gap-1.5 text-xs text-[#55556a] hover:text-[#f59e0b] transition-colors"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Methodology
              </a>
              <a
                href="mailto:indicbench@iitgn.ac.in"
                className="inline-flex items-center gap-1.5 text-xs text-[#55556a] hover:text-[#f59e0b] transition-colors"
              >
                <Mail className="h-3.5 w-3.5" />
                Contact
              </a>
            </div>
          </div>

          {/* Tech stack badges */}
          <div className="py-3 border-t border-[rgba(255,255,255,0.04)]">
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <span className="text-[10px] text-[#55556a] mr-1">Built with</span>
              {TECH_STACK.map((tech) => (
                <span key={tech} className="tech-badge">
                  {tech}
                </span>
              ))}
            </div>
          </div>

          {/* Bottom section: credits + shortcuts hint */}
          <div className="border-t border-[rgba(255,255,255,0.04)] py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[11px] text-[#55556a]">
              <span>&copy; 2026</span>
              <span>&middot;</span>
              <span>
                Built with <Heart className="inline h-3 w-3 text-[#ef4444] mx-0.5" /> at <span className="font-medium text-[#8b8b9e]">IIT Gandhinagar</span>
              </span>
              <span>&middot;</span>
              <span>For the <span className="font-medium text-[#8b8b9e]">IndiaAI Mission</span></span>
            </div>

            <div className="flex items-center gap-3 text-[10px] text-[#55556a]">
              <span className="inline-flex items-center gap-1">
                <Terminal className="h-3 w-3" />
                <kbd className="px-1 py-0.5 rounded bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.08)] font-mono">⌘K</kbd>
                to search
              </span>
            </div>

            {/* Back to top */}
            <button
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-medium text-[#55556a] hover:text-[#f59e0b] hover:bg-[rgba(245,158,11,0.08)] border border-transparent hover:border-[rgba(245,158,11,0.15)] transition-all"
              aria-label="Back to top"
            >
              <ArrowUp className="h-3 w-3" />
              Back to top
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
}
