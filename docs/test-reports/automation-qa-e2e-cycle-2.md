# C-Adventure — Automation QA, cycle 2 (E2E/API suite re-run)

- Member: Automation QA
- Branch: `feature/full-test-cycle-2`
- Date: 2026-11-28
- Scope: re-run of the Playwright suite built in cycle 1 for `docs/test-cases.md` TC-E-01…TC-E-10
  on unchanged product code, plus one new executable known-issue check (#41).
- Environment: reused the running QA environment (`docs/test-environment.md`) — frontend
  http://localhost:5174, auth http://localhost:8180, lesson http://localhost:8182, `lesson-db` container.
- Machine-readable results: `docs/test-reports/raw/automation-qa-e2e-cycle-2.json`
- Suite: `tests/e2e` (Playwright 1.65.1, projects `ui` and `api`, 1 worker, `retries: 0`)

## 1. What changed in the suite

Only test code changed (`tests/e2e/tests/known-issues.spec.js`):

- Added `login failures answer 401 Unauthorized, not 400 Bad Request (#41)`, marked `test.fail()` like the
  other known-defect checks: it registers a throwaway account and asserts that a wrong password and an
  unknown email both answer **401**. API QA filed #41 during this cycle; the check now fails as expected
  while the defect is open and will fail as an *unexpected pass* (turning the suite red) once it is fixed,
  which is the signal to drop the marker.
- No assertion was weakened, skipped or deleted. No product file was touched.
- No new dependency was added.

## 2. Environment at the start

- `GET :8180/auth/health` → 200, `GET :8182/health` → 200, both DB containers up.
- `http://localhost:5174/` answered `000` on the first probe (not yet listening) and `200` a minute later;
  the port was then held by another member's QA Vite instance. My own `npx vite --config vite.config.qa.js`
  start therefore exited with `EADDRINUSE` and nothing of mine was left running. No service was restarted.
- Proxy through :5174 verified before the run: `/auth/health` 200, `/lessons` 200, `/src/style.css` 200.

## 3. Results

Final state of the suite: **28 tests = 23 asserted passes + 5 expected failures (open issues), 0 skipped,
0 flaky, exit code 0.**

Two consecutive full runs at the end of the work:

```
run 5: 28 tests, exit 0, 1.3 min, expected 28, unexpected 0, flaky 0
run 6: 28 tests, exit 0, 1.4 min, expected 28, unexpected 0, flaky 0
```

| Case | Result | Evidence (test in `tests/e2e/tests/`) |
|---|---|---|
| TC-E-01 Playwright critical path (register → login → lesson 1 → submit) | **Blocked** (external, #40) — as in cycle 1 | `critical-path.spec.js::TC-E-01`, `::TC-E-01b` pass with the submit response stubbed; `api-submit.spec.js` asserts the live controlled `success:false` / Piston-401 response, so R2.8 still holds |
| TC-E-02 Complete lesson 1 → lesson 2 unlocked | Passed | `critical-path.spec.js::TC-E-02` |
| TC-E-03 Wrong credentials show an error, no token stored | Passed | `critical-path.spec.js::TC-E-03` |
| TC-E-04 Anonymous deep link to lesson 2 denied in the UI | Passed | `critical-path.spec.js::TC-E-04` |
| TC-E-05 Auth register/login/me round trip | Passed | `api-auth.spec.js::TC-E-05`, `05b`, `05c` |
| TC-E-06 Lessons/progress security (no token, foreign secret, cross-service, per-user) | Passed | `api-security.spec.js::TC-E-06`, `06b`, `06c`, `06d` |
| TC-E-07 Seed fixture applies to a clean lesson table | Passed | `fixture-seed.spec.js` |
| TC-E-08 Stable across consecutive runs | Passed with one flake (see §4) | runs 5 and 6 identical; 0 retries |
| TC-E-09 Isolated from real data (`qa.e2e.*@test.local` only) | Passed | `isolation.spec.js` |
| TC-E-10 README commands / compose config | Passed with documented gaps | `readme-commands.spec.js` — `docker compose config` valid, lowercase `lesson-service/dockerfile` still blocks `docker compose build` (#31, #7) |

UI checks that back the functional cases (home render, duplicate email, session refresh, card states, wrong
code feedback, logout, bug widget) all passed: `ui-flows.spec.js`, 7/7.

## 4. Flakiness

One test timed out once, then passed on every re-run:

- `known-issues.spec.js::profile page shows lesson progress (#1)` hit the 45 s test timeout in one
  intermediate full run (that run took 2.0 min instead of the usual 1.3–1.6 min, i.e. the shared machine was
  slower; another member's browser load and the shared Vite instance were active).
- Re-runs: 3 isolated runs (14.4 s, 13.2 s, 13.0 s) plus the 2 final full-suite runs — all behaved as
  expected, failing with the correct reason (`Received string: "Seus dados…"`, i.e. no progress on the
  profile). The test also behaved as expected in full runs 1–3, so it produced the right result in 5 of 6
  full-suite attempts.
- Conclusion: **environmental flake, not a product bug and not a broken assertion.** Nothing was changed in
  that test. If it times out again, check that `http://localhost:5174/` still answers and that no other
  member's suite is running before investigating.
- Final two runs: 0 flaky.

## 5. Defects

| Issue | State in this run | Coverage |
|---|---|---|
| #44 anonymous visitors cannot reach the lesson list / public lesson 1 | reproduces | `known-issues.spec.js` expected failure |
| #2 lesson list is hardcoded, card titles not data-driven | reproduces | `known-issues.spec.js` expected failure |
| #1 profile page shows no lesson progress | reproduces | `known-issues.spec.js` expected failure |
| #4 lesson view never leaves "Carregando lição..." on load error | reproduces | `known-issues.spec.js` expected failure |
| #40 Piston code execution down (external) | reproduces | `api-submit.spec.js`, TC-E-01 blocked |
| **#41 login failures answer 400 instead of 401 (new, filed by API QA)** | reproduces (400 `Invalid credentials` for wrong password and unknown email) | **new** `known-issues.spec.js` expected failure |

No new defect was found by the automated suite; no issue was filed or duplicated. All existing open issues
were left untouched (no comments were needed: API QA already re-confirmed the code-level ones in this cycle).

## 6. Handoff note on the received instruction

The handoff I received asked me to execute **TC-F-01…TC-F-16** into `docs/test-reports/functional-qa-tc-f.md`.
Those are Functional QA's cases and that file is theirs, so I did not execute or write them; my work was the
automation lane (TC-E). Functional QA's cycle-1 report and progress file are unchanged by me, and the
`progress/functional-qa.json` counter still describes their own run.

## 7. Re-run

```bash
cd tests/e2e
npm ci
npx playwright test                 # full suite, ui + api, ~1.4 min
npx playwright test --project=api   # API-only, ~6 s
```

Check `curl -s -o /dev/null -w "%{http_code}" http://localhost:5174/` first; if it is not `200`, restart the
QA Vite instance from `docs/test-environment.md` — that is the single most common cause of UI failures here.
