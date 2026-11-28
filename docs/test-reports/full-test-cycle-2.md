# C-Adventure — Full Test Cycle 2 Report (re-run on unchanged code)

**Date:** 2026-11-28 · **Branch:** `feature/full-test-cycle-2` (final commit `ce9e89f`) · **Requested by:** Herbert
**Environment:** local QA stack — frontend (Vite, QA config) :5174, auth-service :8180, lesson-service :8182, PostgreSQL containers (`auth_qa` :5434, `lesson_qa` :15433), lesson seed 1–3. Details in `docs/test-environment.md`.

## Why this cycle ran

A full cycle (cycle 1) completed earlier today on the same `main` commit (`54ec356`) with verdict NO-GO. Herbert requested another full test cycle; **no product code changed in between** (verified: `54ec356` is still `main`'s tip), so this cycle is an independent re-run of the same 67-case matrix, producing a fresh measurement and a stability check of every known failure.

## Verdict

**NO-GO** for release — unchanged from cycle 1. The four release blockers all still reproduce on current code:

1. **Code execution cannot succeed at all** — [#40](https://github.com/Herbertph/c-adventure/issues/40) (critical). The hardcoded public Piston API is whitelist-only and returns 401; every `POST /lessons/submit` answers `success:false` (reproduced 5/5, deterministic). Users can never pass an exercise.
2. **The free-lesson funnel is broken** — [#44](https://github.com/Herbertph/c-adventure/issues/44) (major). Anonymous visitors are redirected to `/login` for the lesson list and even the public lesson 1.
3. **The lessons page ignores the API** — [#2](https://github.com/Herbertph/c-adventure/issues/2) (major). It renders a hardcoded list and never calls `GET /lessons`.
4. **User progress is invisible on `/me`** — [#1](https://github.com/Herbertph/c-adventure/issues/1) (major). The API returns the completed lesson; the profile page shows nothing.

Also still reproducing, with fresh evidence comments this cycle: [#9](https://github.com/Herbertph/c-adventure/issues/9) (CORS rejects any real browser origin; QA-only proxy workaround), [#41](https://github.com/Herbertph/c-adventure/issues/41) (login failures return 400 instead of 401), [#16](https://github.com/Herbertph/c-adventure/issues/16)/[#17](https://github.com/Herbertph/c-adventure/issues/17) (403 where 401/404 belong), [#4](https://github.com/Herbertph/c-adventure/issues/4) (lesson page stuck on load error), [#39](https://github.com/Herbertph/c-adventure/issues/39) (frontend crashes on Node 22; QA config workaround).

## Results

67 test cases planned and executed. Per-area results, with cycle-1 comparison:

| Area | Cases | Passed | Failed | Blocked | Cycle 1 |
|---|---|---|---|---|---|
| Functional (TC-F) | 16 | 11 | 4 | 1 | 12 / 3 / 1* |
| API (TC-A) | 22 | 16 | 5 | 1 | identical |
| Mobile & UI (TC-M) | 13 | 4 | 9 | 0 | identical |
| Automation e2e (TC-E) | 10 | 9 | 0 | 1 | identical |
| Regression (TC-R) | 6 | 6 | 0 | 0 | identical |
| **Total** | **67** | **46** | **18** | **3** | 47 / 17 / 3* |

- Pass rate over executable cases: **46 / 64 = 72 %** (cycle 1: 73 %).
- **No result changed direction anywhere in the matrix.** Every failure maps to an already-open issue; **zero new defects, zero new issues** (max issue number is still #44).
- Blocked (3): the submit-success cases TC-F-10, TC-A-17, TC-E-01 — all blocked by [#40](https://github.com/Herbertph/c-adventure/issues/40). The controlled-failure path of submission is fully tested and deterministic.
- \* The one-count difference in Functional is a bookkeeping clarification, not a behavior change: cycle 1's summary quoted TC-F-02 as passed, but its own detailed results — like this cycle's strict re-measurement — count TC-F-02 as **failed** (a real browser origin is rejected by CORS, #9, in the product's documented configuration; the flow passes only through the QA-only proxy workaround, which is how Regression QA's re-run counts it 12/3/1). This cycle uses the strict reading consistently.

## Stability (the point of a re-run)

- The Playwright suite (28 tests, incl. 5 deliberate expected-failure markers for open issues) ran **twice consecutively with identical results, 0 flaky**, `retries: 0` (~1.3 min per run).
- Code execution was probed 5× — 5/5 identical controlled failure (#40). All cycle-1 failures reproduced with the same symptoms and status codes. **The 18 failures are deterministic, not flaky.**
- One 45 s timeout Automation QA saw once on a #1 known-issue check did not recur (12 s in both regression runs) — environmental, not a broken assertion.

## What works

Registration (real 5-field contract, duplicate/invalid paths), login + JWT, `GET /auth/me` (no password leakage), lesson data model and `GET /lessons`/`GET /lessons/1` at API level, sequential unlock (lesson 2 opens after completing lesson 1), progress marking/listing per user, cross-service JWT acceptance (shared secret; forged/expired/alg-none rejected), health endpoints, controlled failure responses from submission. UI flows (login/logout feedback, editor states, submit feedback, bug widget) behave once API calls get through the QA workaround.

## Defects

**Filed this cycle: none** (all symptoms map to the 44 open issues; evidence comments were added to #40, #44, #2, #1, #41, #9).

Severity of the defects evidenced by this cycle — **1 critical, 5 major, 5 minor** (same set as cycle 1): critical [#40](https://github.com/Herbertph/c-adventure/issues/40); major [#44](https://github.com/Herbertph/c-adventure/issues/44), [#2](https://github.com/Herbertph/c-adventure/issues/2), [#1](https://github.com/Herbertph/c-adventure/issues/1), [#9](https://github.com/Herbertph/c-adventure/issues/9), [#39](https://github.com/Herbertph/c-adventure/issues/39); minor [#41](https://github.com/Herbertph/c-adventure/issues/41), [#4](https://github.com/Herbertph/c-adventure/issues/4), [#16](https://github.com/Herbertph/c-adventure/issues/16), [#17](https://github.com/Herbertph/c-adventure/issues/17), [#43](https://github.com/Herbertph/c-adventure/issues/43). The remaining open issues (mobile/a11y, Docker path, docs drift) were confirmed earlier and their cycle-2 evidence is in `mobile-qa-mobile-ui-cycle-2.md` and the per-area reports.

## Blockers and what unblocks them

- **[#40](https://github.com/Herbertph/c-adventure/issues/40)** — tried: direct Piston calls (401, whitelist message), any config override (none — URL hardcoded in `CodeExecutionService.java`). Must happen: the client's developers make the execution backend configurable/self-hosted (or obtain whitelist access). No QA action can lift this.
- **[#9](https://github.com/Herbertph/c-adventure/issues/9) / [#39](https://github.com/Herbertph/c-adventure/issues/39)** — QA-tested only through local workarounds (Origin-strip proxy config; inlined Tailwind QA config). The product fixes belong to the client's developers.

## Recommendation

**NO-GO.** The verdict is now confirmed twice on the same code with a deterministic failure set. A meaningful re-test cycle starts only after the client fixes [#40](https://github.com/Herbertph/c-adventure/issues/40), [#44](https://github.com/Herbertph/c-adventure/issues/44), [#2](https://github.com/Herbertph/c-adventure/issues/2) and [#1](https://github.com/Herbertph/c-adventure/issues/1) — those four turn the app from a demoable backend into a usable course platform. The green, non-flaky automated suite in `tests/e2e/` (28 tests) is the ready-made regression baseline for that re-test.

The QA environment (frontend, both backends, DB containers) has been stopped after delivery; no data volumes were deleted.
