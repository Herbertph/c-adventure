# C-Adventure — Regression QA Report (TC-R-01…TC-R-06)

- Branch: `feature/full-test-cycle`, commit `95ea27b`
- Date: 2026-11-28
- Member: Regression QA
- Machine-readable results: `docs/test-reports/raw/regression-qa-tc-r.json`
- Progress: `docs/test-reports/progress/regression-qa.json`
- Environment (reused, nothing restarted or stopped): frontend `http://localhost:5174` (QA `vite.config.qa.js`), auth `:8180`, lesson `:8182`, `auth-db` `:5434`, `lesson-db` `:15433`. Node v22.12.0, Playwright (chromium), `workers=1`, `retries=0`.

## 1. Summary

| Check | Result |
|---|---|
| Full Playwright suite, run 1 | 27/27 expected, exit 0, 1.3 min |
| Full Playwright suite, run 2 | 27/27 expected, exit 0, 1.3 min |
| Flaky tests detected | **0** (both runs identical, retries disabled so nothing was masked) |
| Functional set TC-F-01…16 re-run | 12 passed / 3 failed / 1 blocked — **no new failures** |
| API set TC-A-01…22 re-run | 16 passed / 5 failed / 1 blocked — **identical to the API QA baseline** |
| Code-execution cases, 5× | 10/10 executions identical and passing (controlled failure) |
| Issues rechecked | 9 still reproduce, 0 fixed since filing |
| New defects found | **0** |
| Broken/flaky test code | **0** |

Every failure below maps to an issue that is already open. Nothing was weakened, skipped or deleted, and no product file was changed.

## 2. Full-suite re-run (TC-R-01, TC-R-02, TC-R-04)

```bash
cd tests/e2e && npx playwright test        # run 1 and run 2, no retries
```

| Run | Tests | Asserted passes | Expected failures (`test.fail()`) | Flaky | Skipped | Exit |
|---|---|---|---|---|---|---|
| 1 | 27 | 23 | 4 (#44, #2, #1, #4) | 0 | 0 | 0 |
| 2 | 27 | 23 | 4 | 0 | 0 | 0 |

The two runs produced the same result for every test, so there is no fail-then-pass pattern to flag. The 4 `x` tests are deliberate `test.fail()` markers for open issues, not improvements or regressions. The frontend on `:5174` stayed up for the whole session (no restart was needed, unlike the Automation QA run).

## 3. Results per regression case

| ID | Case | Result | Evidence |
|---|---|---|---|
| TC-R-01 | Re-run full functional set | **Passed** | TC-F-01…16 re-executed against the running instance: 12 passed, 3 failed (#44 twice, #1), 1 blocked (#40). The functional baseline was 11/4/1; the only difference is TC-F-02 (register), which passes here because the documented QA proxy strips `Origin` — the CORS defect #9 itself still reproduces (see §5). No new failures. |
| TC-R-02 | Re-run full API set | **Passed** | TC-A-01…22 re-executed with `fetch` against `:8180`/`:8182`: 16 passed, 5 failed (#41 ×2, #16 ×2, #17), 1 blocked (#40). Byte-for-byte the same verdicts as the API QA baseline. |
| TC-R-03 | Code-execution cases 5× | **Passed** | `api-submit.spec.js` (live submit) + `ui-flows` wrong-code case, 5 iterations = 10 executions, all passed, all with the identical `success:false` / Piston `401` payload. The block is deterministic, not flaky. |
| TC-R-04 | Re-run e2e critical path | **Passed** | TC-E-01, TC-E-01b, TC-E-02, TC-E-03, TC-E-04 green in both runs, plus 11 UI/API specs. |
| TC-R-05 | Recheck each filed issue | **Passed** (status confirmed) | All nine rechecked issues still reproduce; comments added with this run's evidence. Details in §5. |
| TC-R-06 | Cross-service JWT after environment change | **Passed** | Auth-service JWT accepted by lesson-service (`GET /progress` 200, `GET /auth/me` 200); token signed with the foreign secret rejected `403` by lesson-service and `401` by auth-service; public `GET /lessons/1` still `200`. |

### Functional set re-run detail (TC-R-01)

| Case | Result | Note |
|---|---|---|
| TC-F-01 HomePage | Passed | 0 console errors, 0 page errors, 0 5xx |
| TC-F-02 Register valid | Passed | Through the QA proxy (see §4); stock proxy → `403` (#9) |
| TC-F-03 Duplicate email | Passed | "Email already in use", stays on `#/register` |
| TC-F-04 Invalid email / blanks | Passed | Native validation, 0 requests to `/auth/register` |
| TC-F-05 Login valid | Passed | 168-char JWT, `#/me`, header name + Logout |
| TC-F-06 Wrong password | Passed | "Invalid credentials", no token, stays on `#/login` |
| TC-F-07 Refresh after login | Passed | Token survives, `GET /auth/me` 200, profile renders (first probe raced the render; re-checked with a response wait) |
| TC-F-08 Lesson list anonymous | **Failed** | Redirect to `#/login` — #44 |
| TC-F-09 Lesson 1 anonymous | **Failed** | Redirect to `#/login`, no editor — #44 |
| TC-F-10 Submit correct code | **Blocked** | Live submit → `success:false`, Piston `401` — #40 |
| TC-F-11 Submit wrong code | Passed | "Código incorreto." + `Expected:`/`Actual:` |
| TC-F-12 Lesson 2 after completion | Passed | `POST /progress` 200, cards Completed/Ready, "Simple Math" opens |
| TC-F-13 UserPage progress | **Failed** | No progress section while `GET /progress` = `[1]` — #1 |
| TC-F-14 Logout then protected | Passed | Token cleared, `#/lessons` → `#/login` |
| TC-F-15 Bug widget / contact form | Passed | Widget opens and closes; contact form still does a native GET submit to `/?` with no feedback (#27) |
| TC-F-16 Deep link logged out | Passed | `#/me` → `#/login`, no page errors |

### API set re-run detail (TC-R-02)

Passed: TC-A-01, 02, 03, 04, 05, 06, 09, 10, 11, 12, 13, 15, 18, 19, 20, 22 (16).
Failed: TC-A-07/08 (`400` for wrong password and unknown email, #41), TC-A-14 (`403` instead of `401`, #16), TC-A-16 (`403` instead of `404`, #17), TC-A-21 (`403` instead of `401`, #16).
Blocked: TC-A-17 (correct submission cannot succeed, #40).

Observations unchanged from the API QA run: `GET /lessons` returns ids 1,2,3 in order (#23 not reproducible), and the response still exposes `expectedOutput` of locked lessons (#15).

## 4. Environment note

The re-run reused the QA instance exactly as handed over. Two consequences worth stating plainly:

- **TC-F-02 passes here but the defect behind it is still open.** The QA Vite config removes `Origin`/`Referer`; with a real browser `Origin: http://localhost:5174` the same login/register call is answered `403` (#9, re-verified directly, §5). So the functional baseline's "Failed" for TC-F-02 is a property of the stock setup, not a regression that got fixed.
- **Submit-success cases stay Blocked.** Nothing in this cycle can make `POST /lessons/submit` return `success:true`; #40 is external (public Piston is whitelist-only) plus a hardcoded URL, so a product change is required. TC-F-10, TC-A-17 and TC-E-01's live half remain blocked; the failure-handling path (TC-F-11, TC-A-18, `api-submit.spec.js`) is green.

## 5. Issue recheck (TC-R-05)

| Issue | Status | Evidence on 95ea27b |
|---|---|---|
| [#39](https://github.com/Herbertph/c-adventure/issues/39) Node 22 frontend crash | **Still reproduces** | `npx vite build` with the product config: `ReferenceError: require is not defined at .../frontend/tailwind.config.js:1`. Dev-server path not re-executed (`:5173` is a foreign process, `:5174` runs the QA config); same root cause. |
| [#40](https://github.com/Herbertph/c-adventure/issues/40) Piston execution down | **Still reproduces** | `POST /lessons/submit` → `200 {"success":false,"actual":"Error when executing code: 401 ..."}` in 5 consecutive iterations. |
| [#41](https://github.com/Herbertph/c-adventure/issues/41) Login 400 instead of 401 | **Still reproduces** | Wrong password → `400`; unknown email → `400` ("Invalid credentials"). |
| [#43](https://github.com/Herbertph/c-adventure/issues/43) Icon buttons without name | **Still reproduces** | Header toggle `🌙`: `aria-label=null`, `title=null`, `aria-pressed=null`. Widget close `✕`: `aria-label=null`, `title=null`. |
| [#44](https://github.com/Herbertph/c-adventure/issues/44) Anonymous lesson access | **Still reproduces** | `/#/lessons` and `/#/lessons/1` → `#/login`, no cards/editor, while the API answers `200` for both. |
| [#1](https://github.com/Herbertph/c-adventure/issues/1) `/me` shows no progress | **Still reproduces** | `GET /progress` = `[1]`; `/#/me` shows only Nome/Sobrenome/Email. |
| [#9](https://github.com/Herbertph/c-adventure/issues/9) CORS allow-list | **Still reproduces** | Login with `Origin: http://localhost:5174` → `403`; without `Origin` → `200`. |
| [#16](https://github.com/Herbertph/c-adventure/issues/16) 403 instead of 401 | **Still reproduces** | `GET`/`POST /progress` and `GET /lessons/2` without a token → `403`. |
| [#17](https://github.com/Herbertph/c-adventure/issues/17) 403 instead of 404 | **Still reproduces** | `GET /lessons/999` → `403`. |
| [#2](https://github.com/Herbertph/c-adventure/issues/2) Hardcoded lesson list | **Still reproduces** (observed) | Cards read "Lesson 1: Hello World / Number to String" while the opened lessons are "Hello, C# / Simple Math". |

Comments with this evidence were added to #39, #40, #41, #43 and #44. No issue was closed, edited or re-filed.

## 6. Flakiness assessment

- No test failed and passed between run 1 and run 2: `flaky = 0`.
- Retries are disabled (`retries: 0`), so a green run is a first-attempt result.
- One observation for the record: TC-F-07's profile text needs the `GET /auth/me` response before asserting; a probe that read the page right after the heading appeared saw stale content. The suite's version waits correctly, so this is a pattern to keep in mind for new UI assertions, not a suite defect.
- Runtime is stable: 1.3 min per full run, ±0.1 s per API spec.

## 7. Verdict

**The suite and the build are stable; there are no new defects and no flaky tests.** All 8 failing re-run cases and the 2 blocked cases are open, already-filed issues, so this cycle adds no new work for the client developer.

Release readiness is unchanged and still **NO-GO** on the tested configuration for the reasons the earlier reports gave: login/register are impossible for a real browser origin (#9), the public lesson 1 is unreachable (#44), progress is invisible on the profile (#1), and code execution cannot succeed (#40). None of these is a regression test problem.

## 8. Cleanup

The QA frontend, both backends and both database containers were left running for the handoff (same URLs/ports as `docs/test-environment.md`). Nothing was stopped; the QA Manager stops them when the cycle is delivered.
