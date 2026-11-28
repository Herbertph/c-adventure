# C-Adventure — Full Test Cycle Report

**Date:** 2026-11-28 · **Branch:** `feature/full-test-cycle` (final commit `3d94431`) · **Requested by:** Herbert
**Environment:** local QA stack — frontend (Vite, QA config) :5174, auth-service :8180, lesson-service :8182, PostgreSQL containers (`auth_qa` :5434, `lesson_qa` :15433), lesson seed 1–3. Details in `docs/test-environment.md`.

## Verdict

**NO-GO** for release.

Two critical-path flows are broken for end users and one core feature is dead:

1. **Code execution cannot succeed at all** — [#40](https://github.com/Herbertph/c-adventure/issues/40) (critical). The public Piston API the lesson-service calls (URL hardcoded) went whitelist-only in Feb 2026 and returns 401. Every `POST /lessons/submit` answers `success:false`. Users can never pass an exercise.
2. **The free-lesson funnel is broken** — [#44](https://github.com/Herbertph/c-adventure/issues/44) (major). Anonymous visitors are redirected to `/login` for the lesson list and even the public lesson 1, so a new user cannot try the product.
3. **The lessons page ignores the API** — [#2](https://github.com/Herbertph/c-adventure/issues/2) (major, pre-existing, confirmed). It renders a hardcoded list and never calls `GET /lessons`.
4. Additionally, **login failure status codes are wrong** ([#41](https://github.com/Herbertph/c-adventure/issues/41)), **403 is returned where 401/404 belong** ([#16](https://github.com/Herbertph/c-adventure/issues/16), [#17](https://github.com/Herbertph/c-adventure/issues/17)), **user progress is not visible on `/me`** ([#1](https://github.com/Herbertph/c-adventure/issues/1)), the **frontend crashes on Node 22** ([#39](https://github.com/Herbertph/c-adventure/issues/39) — dev server and `npm run build`), and **CORS blocks the SPA from calling the APIs** outside the QA proxy ([#9](https://github.com/Herbertph/c-adventure/issues/9)).

## Results

67 test cases planned and executed (Mobile & UI expanded its set from 8 to 13 during execution).

| Area | Executed | Passed | Failed | Blocked |
|---|---|---|---|---|
| Functional (TC-F) | 16 | 12 | 3 | 1 |
| API (TC-A) | 22 | 16 | 5 | 1 |
| Mobile & UI (TC-M) | 13 | 4 | 9 | 0 |
| Automation e2e (TC-E) | 10 | 9 | 0 | 1 |
| Regression (TC-R) | 6 | 6 | 0 | 0 |
| **Total** | **67** | **47** | **17** | **3** |

- Pass rate over executable cases: **47 / 64 = 73 %**.
- Blocked (3): the submit-success cases (TC-F-10, TC-A-17, TC-E-01) — all blocked by [#40](https://github.com/Herbertph/c-adventure/issues/40). The controlled-failure path of submission works and was stable.
- Severity of open defects evidenced by this cycle: **1 critical, 5 major, 5 minor** (counts below).
- Regression: the Playwright suite (27 tests) ran twice with identical results, zero flakiness; no new defects. Failures are deterministic and mapped to open issues.

## What works

Registration (with the real 5-field contract), login + JWT, `GET /auth/me` (no password leakage), lesson data model and `GET /lessons`/`GET /lessons/1` at API level, sequential-unlock logic (lesson 2 opens after completing lesson 1 via `POST /progress`), progress marking/listing per user, cross-service JWT acceptance (shared secret works, forged/expired/alg-none tokens rejected), health endpoints, controlled failure responses from code submission.

## Defects (open, evidenced this cycle)

**Filed this cycle**

| Issue | Severity | Summary |
|---|---|---|
| [#40](https://github.com/Herbertph/c-adventure/issues/40) | critical | Code execution dead: hardcoded public Piston API returns 401 (whitelist-only). Fix: self-hosted Piston + configurable URL, whitelisting, or another backend. |
| [#39](https://github.com/Herbertph/c-adventure/issues/39) | major | Frontend dev server and build crash on Node 22 (CommonJS `tailwind.config.js` in ESM package). |
| [#44](https://github.com/Herbertph/c-adventure/issues/44) | major | Anonymous users redirected to /login even for public lesson 1 ([#42](https://github.com/Herbertph/c-adventure/issues/42) is a duplicate). |
| [#41](https://github.com/Herbertph/c-adventure/issues/41) | minor | Login failures return 400 instead of 401. |
| [#43](https://github.com/Herbertph/c-adventure/issues/43) | minor | Icon-only buttons without accessible names. |

**Pre-existing, confirmed still reproducing**

| Issue | Severity | Summary |
|---|---|---|
| [#1](https://github.com/Herbertph/c-adventure/issues/1) | major | `/me` does not show the user's progress. |
| [#2](https://github.com/Herbertph/c-adventure/issues/2) | major | Lessons page uses a hardcoded list, never calls `GET /lessons`. |
| [#9](https://github.com/Herbertph/c-adventure/issues/9) | major | CORS: lesson-service ignores `CORS_ALLOWED_ORIGINS`; both services reject the local SPA origin (QA tested through a proxy workaround). |
| [#4](https://github.com/Herbertph/c-adventure/issues/4) | minor | Lesson page stuck on "Carregando lição…" when load fails. |
| [#16](https://github.com/Herbertph/c-adventure/issues/16) | minor | 403 returned instead of 401 for missing/invalid/expired tokens. |
| [#17](https://github.com/Herbertph/c-adventure/issues/17) | minor | 403 returned instead of 404 for non-existent lessons. |

Other open issues observed along the way (not counted above): [#15](https://github.com/Herbertph/c-adventure/issues/15) (locked lessons expose `expectedOutput`), [#18](https://github.com/Herbertph/c-adventure/issues/18) (progress accepts any lessonId → unlock bypass), [#20](https://github.com/Herbertph/c-adventure/issues/20) (unauthenticated submit), [#21](https://github.com/Herbertph/c-adventure/issues/21), [#22](https://github.com/Herbertph/c-adventure/issues/22) (case-sensitive duplicate accounts), [#23](https://github.com/Herbertph/c-adventure/issues/23), [#24–#28](https://github.com/Herbertph/c-adventure/issues/24), [#34](https://github.com/Herbertph/c-adventure/issues/34) (README drift), [#35–#38](https://github.com/Herbertph/c-adventure/issues/35) (mobile/a11y), [#26](https://github.com/Herbertph/c-adventure/issues/26), [#27](https://github.com/Herbertph/c-adventure/issues/27). [#29–#33](https://github.com/Herbertph/c-adventure/issues/29) cover the broken Docker path and were confirmed during environment setup.

## Blockers and what unblocks them

- **[#40](https://github.com/Herbertph/c-adventure/issues/40)** — what we tried: direct calls to Piston (401 with the whitelist message), checking for any config override (none — URL is hardcoded). What must happen: the client's developers make the execution backend configurable/self-hosted (or obtain whitelist access). Until then, submit-success tests stay blocked; no QA action can lift this.
- **[#39](https://github.com/Herbertph/c-adventure/issues/39)** — what we tried: a QA-only test config that inlines the Tailwind setup, which fully unblocked UI testing locally. The product fix (rename to `.cjs` or convert to ESM) belongs to the client's developers; it also unblocks `npm run build` on Node 22.

## Environment note

Local ports 8080 (Apache) and 5173 (an older dev server of this app) were already occupied on this machine and were left untouched; the QA stack used 5174/8180/8182. Windows reserves TCP 17870–18469, which rules out 18080/18082. Pre-existing compose database volumes were preserved; QA used separate clean databases (`auth_qa`, `lesson_qa`).

The QA environment (frontend, both backends, DB containers) has been stopped after delivery; no data volumes were deleted.

## Recommendation

**NO-GO.** A re-test cycle is worthwhile once [#40](https://github.com/Herbertph/c-adventure/issues/40), [#44](https://github.com/Herbertph/c-adventure/issues/44), [#2](https://github.com/Herbertph/c-adventure/issues/2) and [#1](https://github.com/Herbertph/c-adventure/issues/1) are fixed — those four turn the app from "demoable backend" into "usable course platform". The automated suite in `tests/e2e/` (27 tests, green, 0 flaky) is ready to serve as the regression baseline for that re-test.
