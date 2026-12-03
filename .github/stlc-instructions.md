# GitHub Copilot — STLC Pipeline Context

This repository contains a production-grade **Agentic STLC (Software Testing Life Cycle) Pipeline** for the kata-taskmanager Next.js app. This context helps GitHub Copilot understand the pipeline structure.

## Quick Start

Open GitHub Copilot Chat → select `@stlc-orchestrator` → type `/stlc-run KT-12`

## Pipeline Agents

| Agent | Slash command / trigger | Purpose |
|---|---|---|
| `@stlc-orchestrator` | `/stlc-run`, `/stlc-status`, `/stlc-resume`, `/stlc-report`, `/stlc-reset` | Master driver for all 8 stages |
| `@stlc-setup` | Invoke manually once | One-time setup: install Jest, Playwright, git hooks |
| `@stlc-01-input-analysis` | Called by orchestrator | Normalize any input format |
| `@stlc-02-test-plan` | Called by orchestrator | Test strategy and risk priorities |
| `@stlc-03-test-case-design` | Called by orchestrator | Detailed test cases with traceability |
| `@stlc-04-test-implementation` | Called by orchestrator | Write runnable test code |
| `@stlc-05-test-execution` | Called by orchestrator | Run test suite, capture results |
| `@stlc-06-defect-triage` | Called by orchestrator | Classify failures, Go/No-Go verdict |
| `@stlc-07-metrics-dashboard` | Called by orchestrator | HTML dashboard + metrics update |
| `@stlc-08-pr` | Called by orchestrator | Create GitHub PR with all evidence |

## Slash Commands (for @stlc-orchestrator)

| Command | Description |
|---|---|
| `/stlc-run [input]` | Start pipeline. Input = Jira key (KT-12), file path (.csv/.txt/.md), or pasted text |
| `/stlc-status` | Show stage-by-stage status table for the current run |
| `/stlc-resume` | Resume from the last completed stage |
| `/stlc-report` | Re-generate metrics dashboard only (Stage 7) |
| `/stlc-reset [KEY]` | Archive current run and start fresh |

## Supported Input Formats

| Format | Example |
|---|---|
| Jira story key | `KT-12` |
| Markdown file | `docs/stories/kt-12-story.md` |
| CSV file | `docs/stories/kt-12-acceptance.csv` |
| Plain text file | `docs/stories/kt-12.txt` |
| Raw paste | Paste story text directly in the chat |

**Note**: `.xlsx` files are not supported — export to `.csv` or `.txt` first.

## State and Artifacts

Each pipeline run stores state and artifacts in:
```
docs/agentic-stlc/artifacts/{STORY-KEY}/
  stlc-state.json         ← live pipeline state
  01-input-analysis.md
  02-test-plan.md
  03-test-cases.md
  04-implementation-log.md
  05-execution-report.md
  06-defect-report.md
  07-metrics-summary.md
  08-pr-description.md
```

## Metrics and Dashboard

- **HTML dashboard**: `docs/agentic-stlc/metrics/dashboard.html` (auto-deployed to GitHub Pages on merge to main)
- **Metrics history**: `docs/agentic-stlc/metrics/metrics-history.json` (append-only, updated by post-commit hook and CI)
- **Grafana Cloud**: Daily ETL job pushes metrics via InfluxDB write API (configure `GRAFANA_PUSH_URL` and `GRAFANA_API_KEY` secrets)

## App Under Test

- **Framework**: Next.js 14 App Router
- **APIs**: POST /api/auth/login, POST /api/auth/logout, GET/POST /api/tasks, GET/PUT/DELETE /api/tasks/:id
- **Auth**: Bearer token (custom, 24h TTL in production)
- **Storage**: Upstash Redis (prod) / in-memory (local dev — auto-detected)
- **UI testids**: task-card, task-title, task-status, task-priority, task-assignee, edit-task-button, delete-task-button, task-form, task-submit-button, status-filter, task-list, task-count, logged-in-user, logout-button

## Skills Loaded by Each Stage

| Stage | Skill | Why |
|---|---|---|
| 3 — Test Case Design | `skill-test-oracle.md` | Expert edge case identification and equivalence partitioning |
| 4 — Test Implementation | `skill-test-code-quality.md` | Next.js App Router test patterns, Playwright reliability |
| 6 — Defect Triage | `skill-defect-analysis.md` | Severity rubric, root cause framework, Go/No-Go matrix |
| 7 — Metrics Dashboard | `skill-metrics-interpretation.md` | Coverage thresholds, trend reading, dashboard narrative |
| Any stage reading > 3 files | `skill-context-efficiency.md` | Summary-first loading, memory before re-reading |

## Cross-Session Memory

`docs/agentic-stlc/memory/stlc-memory.md` stores codebase-specific test constraints that persist across pipeline runs:
- Never delete seed tasks t1–t5 in test cases
- Always mock Redis in unit/integration tests
- Auth token TTL is 24h — use mock tokens in tests
- (and others discovered over time)

## First-Time Setup

Run `@stlc-setup` once before the first pipeline run. It installs Jest, Playwright, creates config files, test fixtures, and git hooks.
