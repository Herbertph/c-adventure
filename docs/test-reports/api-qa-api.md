# API & Integration Test Report — api-qa

Date: 2026-11-28 · Branch: `feature/full-test-cycle` · Test cases: `docs/test-cases/api-qa-api-cases.md`
Scope: TC-A-01…TC-A-22 (REST endpoints, validation, security, cross-service JWT) plus the R7 integration checks.

## Environment used

From `docs/test-environment.md`, already running and reused as-is:

| Service | URL | Evidence |
|---|---|---|
| auth-service | http://localhost:8180 | `GET /auth/health` → 200 `OK` |
| lesson-service | http://localhost:8182 | `GET /health` → 200 `OK` |
| lesson seed | ids 1–3 | `GET /lessons` → 3 lessons |

No service was restarted or stopped. All calls were made with `curl` against the services directly (not through the Vite proxy), so proxy behaviour is excluded. Test accounts: `qa.api.*+<epoch>@test.local`, password `QaPass!2345`.

## Result summary

| Result | Count |
|---|---|
| Planned | 22 |
| Executed | 22 |
| Passed | 16 |
| Failed | 5 |
| Blocked | 1 |

## Per-case results

| ID | Case | Result | Observed |
|---|---|---|---|
| TC-A-01 | `GET /auth/health` | **Passed** | 200 `OK` |
| TC-A-02 | `GET /health` (lesson) | **Passed** | 200 `OK` |
| TC-A-03 | Register valid user | **Passed** | 200 `User registered successfully`; body contains no password. Requires all five fields (`firstName`, `lastName`, `email`, `password`, `confirmPassword`) — README drift is #34 |
| TC-A-04 | Register duplicate email | **Passed** | 400 `Email already in use` (not 500). Case-variant duplicate is accepted — #22 |
| TC-A-05 | Register invalid email / blank / weak password | **Passed** | 400 with a field message: `email: Invalid email format`, `password: Password must be at least 10 characters…`, blank names → 400 |
| TC-A-06 | Login correct credentials | **Passed** | 200 + JWT, 3 segments, 161 chars, `sub` = email |
| TC-A-07 | Login wrong password | **Failed** | **400** `Invalid credentials` instead of 401/403; no token (correct) — issue **#41** |
| TC-A-08 | Login unknown email | **Failed** | **400** `Invalid credentials` instead of 401/403; no token (correct) — issue **#41** |
| TC-A-09 | `GET /auth/me` with valid token | **Passed** | 200 `{"id":5,"firstName":"Qaapi","lastName":"Tester","email":"…"}` — no password field |
| TC-A-10 | `GET /auth/me` without token | **Passed** | 401, empty body |
| TC-A-11 | `GET /auth/me` with tampered token | **Passed** | 401 (last signature chars altered) |
| TC-A-12 | `GET /lessons` anonymous | **Passed** | 200, lessons 1–3 in ascending id order. Response includes `expectedOutput` of locked lessons — #15 |
| TC-A-13 | `GET /lessons/1` anonymous | **Passed** | 200 + lesson payload |
| TC-A-14 | `GET /lessons/2` anonymous | **Failed** | **403** instead of 401 — issue **#16** |
| TC-A-15 | `GET /lessons/2` valid token, lesson 1 not completed | **Passed** | 403 (fresh user, no progress) |
| TC-A-16 | `GET /lessons/999` unknown id | **Failed** | **403** instead of 404 (gate runs before lookup; 404 is reached only after a nonsense prerequisite is stored) — issue **#17** |
| TC-A-17 | `POST /lessons/submit` correct code (lesson 1) | **Blocked** | 200 `{"success":false,"actual":"Error when executing code: 401 Unauthorized … Piston …","expected":"Hello, World!"}` — external Piston API refuses (issue **#40**); the failure is controlled (no 500), so R2.8 holds |
| TC-A-18 | `POST /lessons/submit` wrong code | **Passed** | 200 `{"success":false,"expected":"Hello, World!","actual":"…"}` — contract shape as specified; `actual` carries the Piston error rather than program output because of #40 |
| TC-A-19 | `POST /lessons/submit` unknown lesson | **Passed** | 400 `Lição não encontrada.` (message is Portuguese — cosmetic note) |
| TC-A-20 | `POST /progress` valid token, then `GET /progress` | **Passed** | POST → 200 (empty body), GET → `[1]`; repeat POST is idempotent (`[1]`); `GET /lessons/2` then 200 and `/lessons/3` still 403 |
| TC-A-21 | `GET`/`POST /progress` without token | **Failed** | both **403** instead of 401 — issue **#16** |
| TC-A-22 | Token signed with a different secret | **Passed** | forged HS256 token (sub = real user) rejected: `GET /progress` → 403, `GET /lessons/2` → 403; public `GET /lessons/1` → 200 as designed |

## Integration checks (R7, R2.8, R1.7)

| Check | Result | Evidence |
|---|---|---|
| R7.1 token from auth accepted by lesson-service | **Passed** | same JWT: `POST /progress` 200, `GET /progress` `[1]`, `GET /lessons/2` after completion 200 |
| R7.2 token with another secret rejected by lesson-service | **Passed** | 403 on `/progress` and on gated lesson; auth-service also answers 401 for the same token |
| R7.3 one user's progress does not affect another | **Passed** | user A `/progress` = `[]`, user B = `[1]`; A still gets 403 on `/lessons/2` after B completed lesson 1 |
| R2.8 controlled response when the execution API fails | **Passed** | 200 with the error text in `actual`, no stack trace, no 500 |
| R1.7 password never returned | **Passed** | register body is a plain string; `/auth/me` has no `password` |
| Expired token (valid signature, `exp` in the past) | **Passed (rejected)** | `/auth/me` 401; `/progress` 403 (status wrong per #16, but rejected) |
| `alg: none` token | **Passed (rejected)** | `/auth/me` 401; `/progress` 403; `/lessons/2` 403 |
| Token with a subject that has no account | Observation | lesson-service trusts the `sub` and stores progress for it (`POST /progress` 200); it never verifies the user exists. Not a test case — no way to forge such a token without the secret |

## Defects

| Issue | Status in this run | Test cases |
|---|---|---|
| **#41** Login failures return 400 instead of 401 (new, filed by API QA) | reproduces | TC-A-07, TC-A-08 |
| #16 lesson-service 403 instead of 401 | reproduces (comment added) | TC-A-14, TC-A-21 |
| #17 403 instead of 404 for unknown lesson | reproduces (comment added) | TC-A-16 |
| #18 `POST /progress` accepts any lessonId | reproduces, wider than reported: `998`, `-5`, `null`, `"2"` stored; progress `[998,null,-5,2]`; lesson 3 unlocked without solving lesson 2 (comment added) | extra checks on TC-A-20 |
| #19 error responses masked to 403 (`/error` denied) | reproduces: `GET /lessons/abc` → 403, `POST /lessons/submit {}` → 403, malformed JSON → 403, `POST /lessons` → 403 (should be 400/405) | extra checks |
| #21 confirmPassword mismatch accepted | reproduces: mismatched confirmation → 200, account created (comment added to related issues) | extra check |
| #22 case-sensitive registration | reproduces: uppercase address registered a second account, login issues a token with the uppercase `sub` (comment added) | TC-A-04 note |
| #9 CORS rejects the local SPA origin | reproduces: preflight → 403, `GET /lessons` with `Origin: http://localhost:5174` → 403 while the same call without Origin → 200 (comment added) | extra check |
| #40 Piston code execution down | reproduces | TC-A-17 (blocked) |
| #15 `GET /lessons` exposes `expectedOutput` | reproduces | TC-A-12 note |
| #34 README contract drift | reproduces: `{email,password,name}` → 400 `lastName: Last name is required` | TC-A-03 note |
| #23 `GET /lessons` out of order | **not reproduced** — lessons came back in ascending id order (1,2,3) in this environment | — |

## Notes for the next members

- Backends were left running on :8180 and :8182; no configuration was changed.
- The received handoff asked for TC-F-01…TC-F-16 in the browser; those are Functional QA cases and were **not** executed by API QA. As API QA I executed TC-A-01…TC-A-22.
- Only product defect not yet covered by an existing issue was filed as #41; all other failures map to existing open issues, which were re-confirmed with comments instead of duplicate reports.
- Raw machine-readable results: `docs/test-reports/raw/api-qa-api.json`.
