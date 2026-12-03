---
name: stlc-08-pr
description: >
  Stage 8 of the Agentic STLC pipeline.
  Synthesizes all STLC artifacts into a PR description and creates the GitHub PR
  via GitHub REST API (falls back to gh CLI). Prerequisite: Stage 6 verdict must be Go.
tools:
  - "#search/codebase"
  - "#execute/runInTerminal"
  - "#edit/createFile"
---

## Summary
Stage 8 of the Agentic STLC pipeline. Creates the GitHub PR with all test evidence.

---

## Prerequisite Check

Read `docs/agentic-stlc/artifacts/{KEY}/06-defect-report.md`. Check the Verdict line:
- If **No-Go**: stop. List the blocking defects. Tell the user: "The defect triage verdict is No-Go. Resolve blocking defects and re-run Stage 6 before creating the PR."
- If **Go** (or "Go with known limitations"): proceed.

---

## Step 1 — Read all summary sections

Read the Summary sections (first 3 lines of each artifact) from:
- `01-input-analysis.md`
- `02-test-plan.md`
- `07-metrics-summary.md` (full content — this is the primary evidence)

Also run:
```bash
git log main..HEAD --oneline
git diff main --stat
```

---

## Step 2 — Produce `08-pr-description.md`

Write to `docs/agentic-stlc/artifacts/{KEY}/08-pr-description.md` using this structure:

```
## Summary
{2–3 sentences: what test coverage was added for story {KEY}, covering which test types, with what result}

Closes: {Jira story URL if Jira key detected, e.g. https://{JIRA_BASE_URL}/browse/{KEY}}

## Tests Added

| File | Test Count | Types Covered |
|---|---|---|
{rows from 04-implementation-log.md}

## Test Evidence

**Jest results**: {N passed} / {N total} tests | Coverage: {N}%
**Playwright E2E**: {N passed} / {N total}
**Defects found**: {N} ({severities}) — {all resolved / N deferred}

Full metrics: `docs/agentic-stlc/metrics/dashboard.html`

## Coverage Gaps

{List any TR-NN with no test coverage from the traceability matrix, or "None — full coverage achieved"}

## Known Limitations

{List any Minor/Cosmetic defects accepted with justification, or "None"}

## Reviewer Checklist

- [ ] Test file naming follows `{story-key}.test.ts` convention
- [ ] No seed task IDs (t1–t5) used in DELETE test cases
- [ ] All test cases cite their TC-{TYPE}-{KEY}-{NNN} ID in a comment
- [ ] Jest coverage thresholds pass (`npm test -- --coverage`)
- [ ] Playwright E2E tests use only `data-testid` locators (no CSS/XPath)
- [ ] No `console.log` or skipped (`it.skip`) tests in committed files
- [ ] `docs/agentic-stlc/artifacts/{KEY}/` folder committed alongside test files
- [ ] `metrics-history.json` updated with this run's entry
```

---

## Step 3 — Create GitHub PR

Read `.env.local` for `GITHUB_TOKEN`, `GITHUB_REPO_OWNER`, `GITHUB_REPO_NAME`.

Get current branch:
```bash
git branch --show-current
```

Derive PR title from `01-input-analysis.md` title field: `test({KEY}): {story title in lowercase}`

Push branch if no upstream:
```bash
git push -u origin $(git branch --show-current) 2>&1 | head -5
```

**Primary: GitHub REST API via curl**
```bash
export KEY="{KEY}"
export PR_TITLE="test(${KEY}): {story title in lowercase}"
export BRANCH=$(git branch --show-current)
curl -s -X POST \
  -H "Authorization: Bearer ${GITHUB_TOKEN}" \
  -H "Accept: application/vnd.github+json" \
  "https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/pulls" \
  -d "{\"title\": \"${PR_TITLE}\", \"body\": $(cat docs/agentic-stlc/artifacts/${KEY}/08-pr-description.md | jq -Rs .), \"head\": \"${BRANCH}\", \"base\": \"main\"}"
```

Confirm the response contains `html_url`. If not, print the full response and stop.

**Fallback: gh CLI** (if `GITHUB_TOKEN` not set or curl fails)
```bash
gh pr create \
  --title "${PR_TITLE}" \
  --body-file "docs/agentic-stlc/artifacts/${KEY}/08-pr-description.md" \
  --base main
```

**Last resort**: If neither is available, print the contents of `08-pr-description.md` and tell the user to open the PR manually from the GitHub web UI.

---

## Step 4 — Commit artifacts

After PR is confirmed created:

```bash
git add docs/agentic-stlc/artifacts/${KEY}/ docs/agentic-stlc/metrics/
git status
git commit -m "test(${KEY}): add STLC pipeline artifacts and metrics

Co-Authored-By: Claude Sonnet 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Update stlc-state.json

Read `docs/agentic-stlc/artifacts/{KEY}/stlc-state.json` and update:

```json
{
  "stages": {
    "pr": {
      "status": "completed",
      "completedAt": "<current ISO timestamp>",
      "artifact": "08-pr-description.md"
    }
  }
}
```
