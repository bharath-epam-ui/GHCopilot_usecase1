---
name: stlc-skill-metrics-interpretation
description: Expert metrics interpretation for kata-taskmanager. Use when generating the metrics dashboard in Stage 7 — provides coverage thresholds, pass/fail rate analysis, executive summary templates, and trend interpretation.
user-invocable: false
---

# STLC Skill: Metrics Interpretation — Expert Dashboard

Load this skill at the start of **Stage 7 (Metrics Dashboard)** before writing any metrics output.

---

## 1 — Coverage Thresholds

Thresholds are set per file based on criticality, not a uniform global target.

| File | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| `lib/store.ts` | 85% | 80% | 90% | 90% |
| `app/api/tasks/route.ts` | 90% | 80% | **100%** | 90% |
| `app/api/tasks/[id]/route.ts` | 90% | 80% | **100%** | 90% |
| `app/api/auth/login/route.ts` | 90% | 85% | **100%** | 90% |
| `app/api/auth/logout/route.ts` | 80% | 70% | **100%** | 80% |
| `components/TaskCard.tsx` | 70% | 60% | 70% | 70% |
| `components/TaskForm.tsx` | 70% | 60% | 70% | 70% |
| `lib/types.ts` | N/A | N/A | N/A | N/A |
| **Global minimum** | **80%** | **70%** | **80%** | **80%** |

**Evaluation**:
- ✅ Threshold met = ALL per-file thresholds met AND global minimum met
- ❌ Threshold not met = one or more files fall below their threshold

When ❌, name each specific file and metric that fails and by how much. Never just write "threshold not met."

---

## 2 — Pass/Fail Rate Interpretation

Pass rates diagnose test suite **quality**, not just production code quality.

| Rate | Signal | Action |
|---|---|---|
| < 70% on first run | Test quality problem — wrong assumptions, flaky patterns | Audit failing tests for Test Defects before logging Code Defects |
| 70–90% on first run | Normal — good edge case coverage generates expected failures | Triage each failure in Stage 6 |
| > 95% with zero defects | Test suite is too shallow — mostly happy-path tests | Check Traceability Matrix for missing negative tests |
| < 100% after all defects resolved | Either deferred Major defects (explicitly accepted) or flaky tests | Account for each remaining failure explicitly |

**Flaky test signals:**

| Symptom | Likely cause | Fix |
|---|---|---|
| Passes alone, fails in suite | State leakage — mock or store state not reset | `afterEach(() => jest.clearAllMocks())` |
| Intermittent timeouts | Async not awaited properly | Use `waitFor*` patterns; never `setTimeout` |
| Fails in CI only | Env var missing in CI | Add to workflow env block |
| Fails on first daily run | Redis state from yesterday's test | Isolate test data fully; cleanup in `afterAll` |

---

## 3 — Traceability Gap Detection

A **traceability gap** is a TR-NN requirement with no corresponding test case in the matrix.

| Gap type | Definition | Severity | Action |
|---|---|---|---|
| Planning Gap | Story has the requirement; Stage 3 never designed a test for it | P0/P1 → recommend re-running Stage 3; P2/P3 → acceptable for first PR | Flag in Coverage Gaps section |
| Implementation Gap | Test case was designed in Stage 3 but never implemented in Stage 4 | Always a gap regardless of priority | Recommend re-running Stage 4 |
| Intentional Exclusion | Test plan explicitly excluded this TR with documented reason | Not a gap — documented decision | Note in Coverage Gaps as "Excluded: {reason}" |

**A gap is not a defect.** A gap = untested. A defect = tested and failed. Keep them separate in the report.

**Coverage Gaps reporting format:**
```markdown
## Coverage Gaps

| Requirement | Priority | Gap Type | Action |
|---|---|---|---|
| TR-04: Filter by assignee | P1 | Planning Gap | Add TC-API-KT12-NNN before merging |
| TR-07: Performance under load | P3 | Intentional Exclusion | Manual load test only; excluded by test plan |
```

---

## 4 — Executive Summary Template

The Executive Summary is read by people who will NOT look at the charts. Write it to answer: "What did we find?" and "What do we do next?"

**Paragraph 1 — The numbers:**
> "{N} test cases were designed and implemented for story {KEY}, covering {N} unit, {N} integration, {N} API, and {N} E2E tests. The suite achieved {N}% global statement coverage, with {N} tests passing and {N} failing out of {N} total. {N} defects were identified, of which {N} were resolved and {N} were accepted as known limitations."

If coverage is above threshold: *"Coverage exceeds the minimum thresholds for all critical files."*

If below threshold: *"Coverage for {file} is {N}%, below the {M}% threshold — {N} additional test cases covering {specific area} would bring it into compliance."*

**Paragraph 2 — The action:**

Go path:
> "The test suite is ready for code review and merge. All testable requirements have automated coverage{, with the exception of {TR-NN} which {exclusion reason}}. The {N} known limitations are low-severity issues that do not affect correctness or security."

No-Go path:
> "The test suite is NOT ready for merge. {N} blocking defect(s) — {DEF-IDs} — must be resolved first. {Describe what a developer must fix, e.g., 'The auth token invalidation logic in lib/store.ts must return null for logged-out tokens.'}. Re-run Stage 5 and Stage 6 after the fix."

---

## 5 — Historical Trend Interpretation

When `metrics-history.json` has 2+ entries, annotate trend charts with these interpretations:

**Healthy signals:**
- Rising `testCasesTotal` + rising `coveragePercent` → healthy growth; more code tested as codebase grows
- Stable pass rate near 100% → consistent quality; test suite is reliable
- Flat `defectsFound` across stories → stable codebase, consistent QA quality

**Warning signals:**

| Trend | Signal | Interpretation |
|---|---|---|
| Rising tests + flat coverage | Test inflation | Tests added but not covering new paths — too many happy-path duplicates |
| Rising failure rate on old tests | Environmental drift | Node.js bump, dep update, or schema change broke prior tests |
| Spike in defects for one story | High-risk code area | That area needs refactoring; flag for future planning |
| Coverage consistently below threshold | Systemic testing debt | Pre-existing gap, not introduced by this story; document explicitly |

**Data requirements for charts:**
- 1 entry: show "No prior runs — trend data available after next pipeline run"
- 2 entries: show chart with "Limited data — trend direction may not be representative"
- 3+ entries: full confidence
