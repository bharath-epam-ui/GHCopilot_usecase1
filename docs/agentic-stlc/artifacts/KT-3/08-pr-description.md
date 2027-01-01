## Summary
Adds automated test coverage for story KT-3 (dashboard task list): 22 test cases across unit, integration, API and Playwright E2E tests covering all 8 testable requirements. All 22 test cases pass (Jest 16/16 tests, Playwright 8/8 tests) with 0 defects; Jest coverage thresholds are not met (see Known Limitations).

Closes: https://bharathwaj1390.atlassian.net/browse/KT-3

## Tests Added

| File | Test Count | Types Covered |
|---|---|---|
| `__tests__/unit/kt3.test.ts` | 6 | Unit (store seeding, Task contract, per-user namespace, token validation) |
| `__tests__/integration/kt3.test.ts` | 2 | Integration (GET /api/tasks handler, in-memory store) |
| `__tests__/api/kt3.test.ts` | 6 cases / 8 tests | API (GET /api/tasks over HTTP; 401 variants parameterised) |
| `e2e/kt3.spec.ts` | 8 | E2E (task list, badges, count, auth redirects, add-task consistency) |
| `jest.config.ts` | — | Integration project now loads `jest.setup.ts` and maps the `@/` alias |

## Test Evidence

**Jest results**: 16 passed / 16 total tests | Coverage: 26.4% lines (global)
**Playwright E2E**: 8 passed / 8 total
**Defects found**: 0

Full metrics: `docs/agentic-stlc/metrics/index.html` (live: https://bharath-epam-ui.github.io/GHCopilot_usecase1/ after merge)

## Coverage Gaps

None — all TR-01..TR-08 are covered by at least one passing test.

## Known Limitations

- Jest coverage thresholds are not met: global 25.8% statements / 17.3% branches / 24.1% functions / 26.4% lines; `lib/store.ts` 45.2% lines; `app/api/tasks/route.ts` 57.7% lines. The uncovered code is pre-existing and outside KT-3 (POST handler, `[id]` routes, auth routes, Redis branches). `npm test -- --coverage` therefore exits non-zero on thresholds. Follow-up ticket recommended (TODO: create ticket).
- Coverage for `components/*.tsx` cannot be collected (JSX not transformed in the coverage pass).
- Dashboard behaviour on non-401 fetch failures (stuck on "Loading tasks…") is unspecified and untested.

## Reviewer Checklist

- [ ] Test file naming follows `{story-key}.test.ts` convention
- [ ] No seed task IDs (t1–t5) used in DELETE test cases
- [ ] All test cases cite their TC-{TYPE}-{KEY}-{NNN} ID in a comment
- [ ] Jest coverage thresholds pass (`npm test -- --coverage`) — known not to pass, see above
- [ ] Playwright E2E tests use only `data-testid` locators (no CSS/XPath)
- [ ] No `console.log` or skipped (`it.skip`) tests in committed files
- [ ] `docs/agentic-stlc/artifacts/KT-3/` folder committed alongside test files
- [ ] `metrics-history.json` updated with this run's entry

