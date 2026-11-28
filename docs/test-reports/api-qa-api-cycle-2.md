# API & Integration Test Report — Cycle 2 (api-qa)

Date: 2026-11-28 · Branch: `feature/full-test-cycle-2` · Cases: `docs/test-cases/api-qa-api-cases.md`
Scope: TC-A-01…TC-A-22 (REST endpoints, validation, security, cross-service JWT) plus the R7 integration checks.

## Environment used

From `docs/test-environment.md`, already running and reused unchanged (no service restarted or stopped):

| Service | URL | Evidence |
|---|---|---|
| auth-service | http://localhost:8180 | `GET /auth/health` → 200 `OK` |
| lesson-service | http://localhost:8182 | `GET /health` → 200 `OK` |
| lesson seed | ids 1–3 | `GET /lessons` → `[1,2,3]` |
| Postgres containers | `auth-db`, `lesson-db` | `docker ps` → both up |

All calls were made with `curl`/Python `urllib` directly against the services (not through the Vite proxy), so proxy behaviour is excluded. Test accounts: `qa.api.<epoch>@test.local` and `qa.api.b.<epoch>@test.local` (epoch 1795867075 and 17958673xx), password `QaPass!2345`, registered against `auth_qa` during this run. Raw data: `docs/test-reports/raw/api-qa-api-cycle-2.json`.

## Result summary

| Result | Count |
|---|---|
| Planned | 22 |
| Executed | 22 |
| Passed | 16 |
| Failed | 5 |
| Blocked | 1 |

Identical to the cycle-1 baseline (16 / 5 / 1). The code is unchanged since cycle 1, and every cycle-1 failure reproduces with the same status codes. No regression, and no fix either.

## Per-case results

| ID | Case | Result | Observed (cycle 2) |
|---|---|---|---|
| TC-A-01 | `GET /auth/health` | **Passed** | 200 `OK` |
| TC-A-02 | `GET /health` (lesson) | **Passed** | 200 `OK` |
| TC-A-03 | Register valid user | **Passed** | 200 `User registered successfully`; body has no password |
| TC-A-04 | Register duplicate email | **Passed** | 400 `Email already in use` (not 500) |
| TC-A-05 | Register invalid email / blank fields / weak password | **Passed** | 400 with field messages: `email: Invalid email format`, blank names → `firstName: First name must have at least 3 letters` / `lastName: …`, `password: Password must be at least 10 characters, include a letter, a number and a special character` |
| TC-A-06 | Login correct credentials | **Passed** | 200 + JWT, 3 segments, `sub` = email |
| TC-A-07 | Login wrong password | **Failed** | **400** `Invalid credentials` instead of 401/403; no token — issue **#41** |
| TC-A-08 | Login unknown email | **Failed** | **400** `Invalid credentials` instead of 401/403; no token — issue **#41** |
| TC-A-09 | `GET /auth/me` with valid token | **Passed** | 200 `{"id":5,"firstName":"Qaapi","lastName":"Tester","email":"…"}` — no password field |
| TC-A-10 | `GET /auth/me` without token | **Passed** | 401, empty body |
| TC-A-11 | `GET /auth/me` with tampered token | **Passed** | 401 (last signature char altered) |
| TC-A-12 | `GET /lessons` anonymous | **Passed** | 200, ids `[1,2,3]` in ascending order. Response still exposes `initialCode`/`expectedOutput` of locked lessons — #15. #23 (out of order) **not reproduced** again |
| TC-A-13 | `GET /lessons/1` anonymous | **Passed** | 200 + lesson payload |
| TC-A-14 | `GET /lessons/2` anonymous | **Failed** | **403** instead of 401 — issue **#16** |
| TC-A-15 | `GET /lessons/2` valid token, lesson 1 not completed | **Passed** | 403 for a fresh user B with no progress |
| TC-A-16 | `GET /lessons/999` unknown id | **Failed** | **403** instead of 404 — issue **#17** |
| TC-A-17 | `POST /lessons/submit` correct code (lesson 1) | **Blocked** | 200 `{"success":false,"actual":"Error when executing code: 401 Unauthorized … Piston …","expected":"Hello, World!"}` — external Piston API refuses (issue **#40**); failure is controlled (no 500) |
| TC-A-18 | `POST /lessons/submit` wrong code | **Passed** | 200 `{"success":false,"expected":"Hello, World!","actual":"…Piston 401…"}`; `actual` carries the dependency error because of #40 |
| TC-A-19 | `POST /lessons/submit` unknown lesson | **Passed** | 400 `Lição não encontrada.` (message is Portuguese — cosmetic note only) |
| TC-A-20 | `POST /progress` with valid token, then `GET /progress` | **Passed** | POST → 200 (empty body), GET → `[1]`; repeat POST idempotent (`[1]`); `GET /lessons/2` then 200 and `GET /lessons/3` still 403 |
| TC-A-21 | `GET`/`POST /progress` without token | **Failed** | both **403** instead of 401 — issue **#16** |
| TC-A-22 | Token signed with a different secret | **Passed** | forged HS256 token rejected: `/progress` → 403, `/lessons/2` → 403; public `/lessons/1` → 200 as designed |

## Integration checks (R7, R2.8, R1.7)

| Check | Result | Evidence |
|---|---|---|
| R7.1 token from auth-service accepted by lesson-service | **Passed** | same JWT: `POST /progress` 200, `GET /progress` `[1]`, `GET /lessons/2` after completion 200 |
| R7.2 token signed with another secret rejected by lesson-service | **Passed** | 403 on `/progress` and on the gated lesson; auth-service answers 401 for the same token |
| R7.3 one user's progress does not affect another | **Passed** | user A `/progress` = `[]` and still 403 on `/lessons/2` after user B completed lesson 1 |
| R2.8 controlled response when the execution API fails | **Passed** | 200 with the error text in `actual`, no stack trace, no 500 |
| R1.7 password never returned | **Passed** | register body is a plain string; `/auth/me` has no `password` |
| Expired token (valid signature, `exp` in the past) | **Passed (rejected)** | `/auth/me` 401; `/progress` 403 (wrong status per #16, but rejected) |
| `alg: none` token | **Passed (rejected)** | `/auth/me` 401 |
| CORS preflight from the local SPA origin | **Observation** | `OPTIONS /auth/login` with `Origin: http://localhost:5174` → 403 `Invalid CORS request`; same on lesson-service — #9 reproduces |

## Additional checks (re-confirmed from cycle 1)

| Check | Result | Evidence |
|---|---|---|
| #34 README register contract | reproduces | `{email,password,name}` → 400 `lastName: Last name is required`; all five fields required |
| #21 `confirmPassword` mismatch | reproduces | mismatched confirmation → **200**, account created |
| #22 case-sensitive registration | reproduces | same address in upper case → **200**, second account; login with the upper-case form issues a token whose `sub` is upper case |
| #18 arbitrary `lessonId` in `POST /progress` | reproduces | user A `lessonId: 998` → 200 (no body); `GET /progress` → `[998]` |
| #19 error masking via 403 | reproduces | `GET /lessons/abc` → 403; `POST /lessons/submit {}` → 403 (should be 400) |

## Defects

No new issue was filed: every failure and observation in this run maps to an issue that is already open, and no new symptom appeared.

| Issue | Status in this run | Test cases |
|---|---|---|
| **#41** Login failures return 400 instead of 401 | reproduces (comment added with cycle-2 evidence) | TC-A-07, TC-A-08 |
| #16 lesson-service 403 instead of 401 | reproduces | TC-A-14, TC-A-21 |
| #17 403 instead of 404 for unknown lesson | reproduces | TC-A-16 |
| #18 `POST /progress` accepts any lessonId | reproduces | extra check |
| #19 error responses masked to 403 | reproduces | extra check |
| #21 confirmPassword mismatch accepted | reproduces | extra check |
| #22 case-sensitive registration | reproduces | TC-A-04 note |
| #9 CORS rejects the local SPA origin | reproduces | extra check |
| #40 Piston code execution down | reproduces | TC-A-17 (blocked) |
| #15 `GET /lessons` exposes `expectedOutput` | reproduces | TC-A-12 note |
| #34 README contract drift | reproduces | TC-A-03 note |
| #23 `GET /lessons` out of order | **not reproduced** — lessons 1,2,3 in ascending order | — |

## Notes for the next members

- Backends were left running on :8180 and :8182; no configuration was changed, no service restarted.
- The received handoff asked for TC-F-01…TC-F-16 in the browser. Those are Functional QA cases: they were not executed here. As API QA I executed TC-A-01…TC-A-22. `docs/test-reports/functional-qa-tc-f.md` still holds cycle-1 results, so the functional cycle-2 run is outstanding when this report was written.
- Submission still cannot succeed in this environment (#40, external). Only the controlled-failure path was testable.
- Raw machine-readable results: `docs/test-reports/raw/api-qa-api-cycle-2.json`.
