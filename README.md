<div align="center">

# IndicBench

**Benchmarks for Indian AI. Built in India, for Indian problems.**

[![Live](https://img.shields.io/badge/live-indicbench.iitgn.ac.in-8B5CF6?style=flat-square)](https://indicbench.iitgn.ac.in)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow?style=flat-square)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![Bun](https://img.shields.io/badge/runtime-Bun-white?style=flat-square&logo=bun)](https://bun.sh)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=flat-square)](#contributing)

</div>

---

Ask GPT-4 to summarise a US tax return and it does fine. Ask it whether a transaction violates an RBI circular, or which IPC section applies to a FIR scenario, or how much GST applies to a specific HSN code — and suddenly the model is guessing.

Global benchmarks were never built for this. MMLU doesn't know what UPI is. HELM has no opinion on NEP 2020. And almost nothing tests a model's grasp of Hinglish, the way most Indians actually type.

IndicBench is an attempt to fix that. It's an open platform that evaluates LLMs on tasks that only make sense in an Indian context — legal, financial, healthcare, vernacular, education — with a live leaderboard, side-by-side model comparison, and the ability to run your own evaluations.

## What's actually being tested

Five domains, seventeen benchmarks, each grounded in real Indian institutions and instruments — not translated versions of American tests.

| Domain | Benchmarks | What it checks |
|---|---|---|
| **Legal** | IPC Section Reasoning · Constitutional Law QA · GST Compliance · Contract Drafting | Does the model know the IPC, the Constitution, the Contract Act of 1872 — and GST rates/HSN codes? |
| **Fintech** | UPI Transaction Reasoning · RBI Compliance · Income Tax Computation · Credit Scoring | Anomaly detection in UPI flows, compliance against RBI circulars, old vs new tax regime math, CIBIL-style scoring. |
| **Healthcare** | Ayushman Bharat Comprehension · Indian Pharmacopeia · Rural Healthcare Triage | Scheme eligibility, drug/dosage standards per Indian Pharmacopeia, triage in rural scenarios. |
| **Vernacular** | Hindi Logical Reasoning · Hinglish Code-Mixed QA · Tamil & Bengali Reasoning | Reasoning in pure Hindi, in code-mixed Hinglish, and across Dravidian + Indo-Aryan scripts. |
| **Education** | NEP 2020 Comprehension · JEE/NEET-Style Reasoning · CBSE Curriculum QA | Policy literacy, competitive-exam problem solving, and curriculum knowledge in Indian formats. |

Every benchmark ships with a difficulty rating and question count; the full set lives in [`prisma/seed.ts`](prisma/seed.ts) if you want to see exactly what's in scope.

## The platform

- **Leaderboard** — model rankings you can slice by domain, difficulty, and provider.
- **Model comparison** — accuracy, latency, and cost side by side, because a model that's right but 10× the price is a different decision.
- **Run your own eval** — point any OpenRouter-compatible model at any benchmark and get a graded score (LLM-as-judge with heuristic fallback). Self-serve API keys with rate limits; the endpoint reports an honest "unavailable" state until a provider is configured.
- **Model pages** — server-rendered profile per model with rank, category scores, and per-benchmark provenance.
- **Community voting** — head-to-head model battles feed an Elo rating.
- **Analytics** — heatmaps, trends, difficulty curves, and cost-performance trade-offs.
- **Methodology** — documented scoring, grading, and an honest limitations section. Every result carries a provenance string; nothing is fabricated.

Built with Next.js 16, Prisma (PostgreSQL), and a Bun toolchain. Deployed at **[indicbench.iitgn.ac.in](https://indicbench.iitgn.ac.in)**.

## Why this exists

India has 22 official languages, its own legal code, UPI-scale digital payments, and a public health scheme with hundreds of millions of beneficiaries. The models deployed here are increasingly the same global ones everyone else uses — but nobody was measuring how well they handle *this* context.

IndicBench exists so that researchers, enterprises, and policymakers can answer that question with data instead of vibes.

## Getting it running

```bash
git clone https://github.com/Govindu1729/indicbench.git
cd indicbench
bun install
cp .env.example .env
bunx prisma db push
bunx prisma db seed
bun run dev
```

The app runs on `localhost:3000`. Database setup details are in [docs](docs/).

## Docs

- [OpenAPI spec](docs/openapi.yaml) — full HTTP API reference (import into Postman/Swagger UI)
- [BenchLM integration](docs/BENCHLM-INTEGRATION.md) — syncing external evaluation data
- [Database schema](prisma/schema.prisma) — Prisma models and relationships
- [Methodology](https://indicbench.iitgn.ac.in/methodology) — how scoring and grading work (in-app)

## Docker

A multi-stage Dockerfile is included for self-hosting:

```bash
docker build -t indicbench .
docker run -p 3000:3000 --env-file .env indicbench
```

See `docker-compose.yml` for a compose-based setup.

## Contributing

The benchmarks are only as good as the people who stress-test them. If you spot a flawed question, a missing domain, or a model that scored unfairly — [open an issue](https://github.com/Govindu1729/indicbench/issues). PRs welcome; keep questions grounded in real Indian context and cite sources.

## License

MIT. Use it, fork it, cite it.

---

<div align="center">

<sub>part of the IndiaAI Mission ecosystem · built at IIT Gandhinagar</sub>

</div>