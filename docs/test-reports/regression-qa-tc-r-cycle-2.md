# C-Adventure — Regression QA, cycle 2 (TC-R-01…TC-R-06)

- Branch: `feature/full-test-cycle-2`, commit `5791fcd` (no product file changed since the Automation QA commit `606b533`, verified with `git diff --stat`)
- Date: 2026-11-28
- Member: Regression QA
- Machine-readable results: `docs/test-reports/raw/regression-qa-tc-r-cycle-2.json`
- Environment (reused, nothing restarted or stopped): frontend `http://localhost:5174`, auth `:8180`, lesson `:8182`, `auth-db` `:5434`, `lesson-db` `:15433`. Pre-flight: `:5174/` → 200, `:8180/auth/health` → 200, `:8182/health` → 200.

## 1. Summary

| Check | Result |
|---|---|
| Full Playwright suite, run 1 | 28/28 expected (23 asserted + 5 known-issue expected failures), exit 0, 1.3 min |
| Full Playwright suite, run 2 | identical, exit 0, 1.3 min |
| Flaky tests | **0** (`retries: 0`, no fail-then-pass) |
| Functional set TC-F-01…16 re-run | 12 passed / 3 failed / 1 blocked — **no new failures** |
| API set TC-A-01…22 re-run | 16 passed / 5 failed / 1 blocked — **identical to the API QA cycle-2 baseline** |
| Code execution, 5× | 5/5 identical controlled failure, deterministic (#40) |
| Issues rechecked | #40, #44, #2, #1, #41, #9 all still reproduce |
| New defects / new issues | **0 / 0** |
| Broken or flaky test code | **0** |

Totals for the regression lane: 44 cases, 34 passed, 8 failed, 2 blocked — the same verdicts as the cycle-1 regression run.

## 2. Full-suite re-runs (TC-R-01, TC-R-02, TC-R-04)

```bash
cd tests/e2e && npx playwright test        # run 1 and run 2
```

| Run | Tests | Asserted passes | Expected failures (`test.fail()`) | Flaky | Skipped | Exit | Duration |
|---|---|---|---|---|---|---|---|
| 1 | 28 | 23 | 5 (#44, #2, #1, #41, #4) | 0 | 0 | 0 | 1.3 min |
| 2 | 28 | 23 | 5 | 0 | 0 | 0 | 1.3 min |

Every test produced the same verdict in both runs. The 5 `x` results are deliberate `test.fail()` markers for open issues, not regressions. `:5174` answered 200 throughout; no navigation timeouts occurred.

## 3. Results per regression case

| ID | Case | Result | Evidence |
|---|---|---|---|
| TC-R-01 | Re-run full functional set | **Passed** | TC-F-01…16 re-executed through the suite plus targeted browser probes: 12 passed, 3 failed (#44 twice, #1), 1 blocked (#40) — identical to the functional baseline. |
| TC-R-02 | Re-run full API set | **Passed** | TC-A-01…22 re-executed against `:8180`/`:8182`: 16 passed, 5 failed (#41 ×2, #16 ×2, #17), 1 blocked (#40). Same verdicts as the API QA baseline. |
| TC-R-03 | Code-execution cases 5× | **Passed** | 5 live `POST /lessons/submit` calls + the `api-submit` spec in both suite runs: all `success:false` with the identical Piston `401` payload. Block is deterministic; flakiness 0. |
| TC-R-04 | Re-run e2e critical path | **Passed** | `critical-path.spec.js` TC-E-01, 01b, 02, 03, 04 and all 7 `ui-flows` tests green in both runs. |
| TC-R-05 | Recheck filed issues | **Passed** (status confirmed) | #40, #44, #2, #1, #41, #9 rechecked on `5791fcd`; all still reproduce. Comments added with this run's evidence. |
| TC-R-06 | Cross-service JWT | **Passed** | Auth-service JWT accepted by lesson-service (`GET /progress` 200); `/auth/me` 200; foreign-secret token rejected (401 at auth, 403 at lesson); `GET /lessons/1` public 200. |

### Functional set detail (TC-R-01)

| Case | Result | Note |
|---|---|---|
| TC-F-01 Home | Passed | Renders, 0 console/page errors |
| TC-F-02 Register valid | Passed | UI registration works through the QA proxy (Origin stripped); redirect to `#/login` |
| TC-F-03 Duplicate email | Passed | "Email already in use", stays on form |
| TC-F-04 Invalid email | Passed | Native validation, 0 requests |
| TC-F-05 Login valid | Passed | `#/me`, 179-char JWT stored |
| TC-F-06 Wrong password | Passed | "Invalid credentials", no token |
| TC-F-07 Refresh | Passed | Token and profile survive reload |
| TC-F-08 Anonymous lesson list | **Failed** | Redirect to `#/login` — #44 |
| TC-F-09 Anonymous lesson 1 | **Failed** | Redirect to `#/login`, no editor — #44 |
| TC-F-10 Submit correct code | **Blocked** | Piston `401` (#40) |
| TC-F-11 Submit wrong code | Passed | Failure state with Expected/Actual |
| TC-F-12 Lesson 2 after completion | Passed | `POST /progress` 200 → "Simple Math" opens with editor |
| TC-F-13 Profile progress | **Failed** | API returns `[1]`, `#/me` shows only Nome/Sobrenome/Email — #1 |
| TC-F-14 Logout then protected | Passed | Token cleared, `#/login` |
| TC-F-15 Bug widget / contact form | Passed | Widget opens (suite covers success/close); contact form's native GET submit remains #27 |
| TC-F-16 Deep link logged out | Passed | `#/me` → `#/login`, no page errors |

### API set detail (TC-R-02)

Passed: TC-A-01, 02, 03, 04, 05, 06, 09, 10, 11, 12, 13, 15, 18, 19, 20, 22 (16).
Failed: TC-A-07/08 (`400` for wrong password and unknown email, #41), TC-A-14 (`403` instead of `401`, #16), TC-A-16 (`403` instead of `404`, #17), TC-A-21 (`403` instead of `401`, #16).
Blocked: TC-A-17 (correct submission cannot succeed, #40).

Unchanged observations: `GET /lessons` returns ids 1,2,3 in order (no repro of #23) and still exposes `expectedOutput`/`initialCode` of locked lessons (#15).

## 4. Issue recheck (TC-R-05)

| Issue | Status on 5791fcd | Evidence |
|---|---|---|
| [#40](https://github.com/Herbertph/c-adventure/issues/40) Piston execution down | **Still reproduces** | 5/5 submits → `200 {"success":false,"actual":"Error when executing code: 401 ..."}` |
| [#44](https://github.com/Herbertph/c-adventure/issues/44) Anonymous lesson access | **Still reproduces** | `/#/lessons` and `/#/lessons/1` → `#/login`, 0 cards, no editor; API 200 |
| [#2](https://github.com/Herbertph/c-adventure/issues/2) Hardcoded lesson list | **Still reproduces** | 0 `GET /lessons` calls; cards "Lesson 1: Hello World / Number to String / Conditionals" vs API "Hello, C# / Simple Math / Text Output" |
| [#1](https://github.com/Herbertph/c-adventure/issues/1) `/me` shows no progress | **Still reproduces** | `GET /progress` = `[1]`; no progress section on `#/me` |
| [#41](https://github.com/Herbertph/c-adventure/issues/41) Login 400 instead of 401 | **Still reproduces** | Wrong password and unknown email → `400 Invalid credentials` |
| [#9](https://github.com/Herbertph/c-adventure/issues/9) CORS allow-list | **Still reproduces** | `OPTIONS /auth/login` with `Origin: http://localhost:5174` → 403; register with Origin → 403 "Invalid CORS request", without → 200; `GET /lessons` with Origin → 403 |
| [#16](https://github.com/Herbertph/c-adventure/issues/16) / [#17](https://github.com/Herbertph/c-adventure/issues/17) status codes | **Still reproduce** | Observed through the failing TC-A-14/16/21 |
| [#4](https://github.com/Herbertph/c-adventure/issues/4) lesson view stuck on load error | **Still reproduces** | Known-issue check still an expected failure in both suite runs |

Comments with this run's evidence were added to #40, #44, #2, #1, #41 and #9. No issue was closed, edited or re-filed. UI/mobile-only issues (#24, #25, #28, #35–#38, #43) were not re-executed here; their cycle-2 evidence is in `mobile-qa-mobile-ui-cycle-2.md`.

## 5. Flakiness assessment

- Two full suite runs, `retries: 0`: 0 flaky, 0 unexpected results, no timing outliers (~1.3 min both).
- The single 45 s timeout Automation QA saw once on `known-issues.spec.js::profile page shows lesson progress (#1)` did **not** recur (that check took 12.0 s and 12.1 s here). It remains an environmental slow-machine flake, not a broken assertion.
- No test was weakened, skipped or deleted; no test-code change was needed, so nothing was handed to Automation QA.

## 6. Verdict

**Stable suite, no new defects, no flaky tests, no test-code problems.** All 8 failing and 2 blocked re-run cases map to already-open issues, so this cycle adds no new work for the client developer.

Release readiness remains **NO-GO** on the tested configuration: a real browser origin is still rejected (#9), anonymous lesson access is still broken (#44), profile progress is still invisible (#1), and code execution cannot succeed (#40).

## 7. Cleanup

Nothing was started, restarted or stopped. The QA frontend, both backends and both DB containers were left running for the QA Manager, who stops them when the cycle is delivered.
