# C-Adventure — Automation QA: E2E and API test suite

Member: Automation QA · Branch: `feature/full-test-cycle` · Date: 2026-11-28
Scope: test cases TC-E-01…TC-E-10 from `docs/test-cases.md`.

## What was built

A Playwright suite under `tests/e2e/` (test code only — no product file changed):

| Path | Purpose |
|---|---|
| `tests/e2e/playwright.config.js` | 2 projects (`ui`, `api`), 1 worker, 0 retries, starts the QA Vite instance on :5174 if it is down |
| `tests/e2e/tests/critical-path.spec.js` | TC-E-01, TC-E-01b, TC-E-02, TC-E-03, TC-E-04 |
| `tests/e2e/tests/ui-flows.spec.js` | UI checks that back several TC-F cases (home, duplicate email, refresh, cards, wrong code, logout, bug widget) |
| `tests/e2e/tests/api-auth.spec.js` | TC-E-05 (register → login → /auth/me, rejects bad tokens, duplicate email) |
| `tests/e2e/tests/api-security.spec.js` | TC-E-06 (anonymous, forged-secret token, cross-service token + unlock gate, per-user progress) |
| `tests/e2e/tests/api-submit.spec.js` | Live `POST /lessons/submit` behaviour while code execution is blocked (#40) |
| `tests/e2e/tests/fixture-seed.spec.js` | TC-E-07 (seed fixture applies to a clean lesson table, rolled back; matches the live service) |
| `tests/e2e/tests/isolation.spec.js` | TC-E-09 (fresh `qa.e2e.*@test.local` accounts, no shared state) |
| `tests/e2e/tests/readme-commands.spec.js` | TC-E-10 (compose config valid, documented build gap still accurate) |
| `tests/e2e/tests/known-issues.spec.js` | Open defects as executable checks, marked `test.fail()` with the issue number |
| `tests/e2e/fixtures/seed-lessons.sql` | 3-lesson seed fixture (same data as `docs/test-environment.md`) |
| `tests/e2e/scripts/apply-seed.sh` | Applies the fixture to `lesson_qa` (destructive, manual) |

Environment used: frontend http://localhost:5174 (`vite.config.qa.js`), auth http://localhost:8180,
lesson http://localhost:8182, `lesson-db` container for the seed check. No port of another program was stopped.

## Results

Two consecutive full runs, no retries, no skips:

```
run 1: 27 tests, exit 0, 1.4 min
run 2: 27 tests, exit 0, 1.4 min
raw:   23 asserted passes, 4 expected failures (open issues), 0 flaky, 0 skipped
```

| Case | Result | Evidence |
|---|---|---|
| TC-E-01 Playwright critical path (register → login → lesson 1 → submit correct code) | **Blocked** (external, #40) | `TC-E-01`, `TC-E-01b` pass with the submit response stubbed: registration, login, lesson render, editor prefill, success state, progress persisted through the real `POST /progress`, next-lesson navigation. Live submission cannot succeed: `api-submit.spec.js` asserts the controlled `success:false` / 401-Piston response (R2.8). |
| TC-E-02 Complete lesson 1 → lesson 2 unlocked | Passed | `TC-E-02`: real progress API, cards show Completed/Ready/Locked, lesson 2 opens with backend title "Simple Math". |
| TC-E-03 Wrong credentials show error | Passed | `TC-E-03`: error text visible, no token stored, stays on #/login. |
| TC-E-04 Anonymous cannot open lesson 2 | Passed | `TC-E-04`: redirected to #/login, lesson content not rendered. |
| TC-E-05 Auth register/login/me round trip | Passed | `TC-E-05`, `05b`, `05c`: 200 + JWT, `/auth/me` returns id/firstName/lastName/email and no password, garbage token rejected, duplicate email → 4xx (not 500). |
| TC-E-06 Lessons/progress security | Passed | `TC-E-06`, `06b`, `06c`, `06d`: anonymous progress rejected, foreign-secret JWT rejected, cross-service token accepted with the unlock gate intact, per-user progress isolated. |
| TC-E-07 Seed fixture | Passed | `TC-E-07`: script applies to a clean `lesson` table (BEGIN → seed → count=3 → ROLLBACK), live `GET /lessons` matches ids/titles/expectedOutput. |
| TC-E-08 Stable on two consecutive runs | Passed | Runs 1 and 2 identical (27/27 expected, 0 flaky). |
| TC-E-09 Isolated from real data | Passed | `TC-E-09`: unique `qa.e2e.*@test.local` addresses per run, second account starts with empty progress. |
| TC-E-10 README commands | Passed with documented gaps | `TC-E-10`: `docker compose config` valid; `lesson-service/dockerfile` (lowercase, no `Dockerfile`) still makes `docker compose build` impossible (#31, #7, #29, #30); `mvnw` present in both services. Gap documented in `docs/test-environment.md`. |

## Defects

- **Filed:** [#42](https://github.com/Herbertph/c-adventure/issues/42) — the free lesson 1 and the lesson list are unreachable for anonymous visitors; the SPA redirects `#/lessons` and `#/lessons/1` to `#/login` although `GET /lessons/1` is public (R2.2, TC-F-08/09). Severity major. Functional QA filed the same defect 35 s later as [#44](https://github.com/Herbertph/c-adventure/issues/44); **#44 is the canonical issue** (defect label, fuller body) and #42 is kept only as the automation-evidence duplicate — the regression test now points at #44.
- **Reproduced live and commented (previously code-inspection only):** [#1](https://github.com/Herbertph/c-adventure/issues/1) `/me` shows no progress, [#2](https://github.com/Herbertph/c-adventure/issues/2) hardcoded lesson list / wrong card titles, [#4](https://github.com/Herbertph/c-adventure/issues/4) lesson page stuck on "Carregando lição..." after a failed load.
- These four issues are encoded in `tests/e2e/tests/known-issues.spec.js` with `test.fail()`, so the suite stays green while they are open and turns red when a fix lands (remove the marker with the fix).

## Notes for the next member

- `tests/e2e/tests/known-issues.spec.js` tests are *expected* failures, not passing checks. When an issue closes, delete its `test.fail()` line and the test becomes a normal regression check.
- The suite needs the frontend on :5174. If it is down, `playwright.config.js` starts it with `vite.config.qa.js`; while I ran the suite another member edited that file, Vite restarted and dropped the port — restarting fixed it, so check :5174 before blaming a test.
- The QA Manager's handoff asked for TC-F-01…TC-F-16 results in `docs/test-reports/raw/functional-qa.json`; that work was owned and delivered by Functional QA (`docs/test-reports/functional-qa-tc-f.md`, 11 passed / 4 failed / 1 blocked), so I did not duplicate it. My UI tests independently exercise TC-F-01, 03, 05, 06, 07, 11, 14, 15, 16 and confirm the same defects (#44, #1, #40).
- Nothing was changed in product code. `frontend/vite.config.qa.js` and `frontend/tailwind.qa.config.cjs` are local QA config (untracked by design).

## Re-run

```bash
cd tests/e2e
npm ci
npx playwright test                      # full suite (ui + api)
npx playwright test --project=api        # API-only, ~5 s
```
