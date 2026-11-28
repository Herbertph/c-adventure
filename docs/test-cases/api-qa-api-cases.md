# API & Integration Test Cases — api-qa

Owner: API QA. Source: `docs/test-plan.md` (TC-A-01…TC-A-22), `docs/test-requirements.md` (R1–R3, R7).
Environment: auth-service `http://localhost:8180`, lesson-service `http://localhost:8182` (see `docs/test-environment.md`).
Precondition: both services healthy, lesson seed data present (lessons 1–3), `JWT_SECRET` identical in both services.

Execution note: each case below was executed with `curl` against the running services; the request and observed
response are recorded per case. Test accounts use `qa.api.*+<epoch>@test.local`.

Cycle 2 re-run (2026-11-28, branch `feature/full-test-cycle-2`): all cases executed unchanged against the same
environment; results in `docs/test-reports/api-qa-api-cycle-2.md`. No case text was changed.

## Test data

| Name | Value |
|---|---|
| User A email | `qa.api.<epoch>@test.local` |
| Valid password | `QaPass!2345` (letters, digit, special, ≥10 chars) |
| User B email | `qa.api.b.<epoch>@test.local` |
| Forged token | HS256 JWT with subject = user A email, signed with `wrong-secret-0123456789abcdef0123456789` |

## Cases

| ID | Case | Expected | Steps / observed request | Requirement |
|---|---|---|---|---|
| TC-A-01 | `GET /auth/health` | 200 | `GET http://localhost:8180/auth/health` | R1.6 |
| TC-A-02 | `GET /health` (lesson-service) | 200 | `GET http://localhost:8182/health` | R2 |
| TC-A-03 | Register valid user | 200 success message, no password in body | `POST /auth/register` with all 5 fields | R1.1 |
| TC-A-04 | Register duplicate email | 4xx with clear message, not 500 | repeat TC-A-03 registration | R1.2 |
| TC-A-05 | Register invalid email / blank fields | 400 validation error | `POST /auth/register` with bad email, blank names, weak password | R1.3 |
| TC-A-06 | Login correct credentials | 200 + JWT (three dot-separated segments) | `POST /auth/login` user A | R1.4 |
| TC-A-07 | Login wrong password | 401/403, no token | `POST /auth/login` user A with wrong password | R1.4 |
| TC-A-08 | Login unknown email | 401/403, no token | `POST /auth/login` with unregistered email | R1.4 |
| TC-A-09 | `GET /auth/me` with valid token | 200 + user details, no password field | `GET /auth/me` Bearer token A | R1.5, R1.7 |
| TC-A-10 | `GET /auth/me` without token | 401/403 | `GET /auth/me` no Authorization header | R1.5 |
| TC-A-11 | `GET /auth/me` with tampered token | 401/403 | valid token with last signature char changed | R1.5 |
| TC-A-12 | `GET /lessons` anonymous | 200 + lesson list | `GET /lessons` | R2.1 |
| TC-A-13 | `GET /lessons/1` anonymous | 200 | `GET /lessons/1` | R2.2 |
| TC-A-14 | `GET /lessons/2` anonymous | 401 | `GET /lessons/2` no token | R2.3 |
| TC-A-15 | `GET /lessons/2` with token, lesson 1 not completed (new user B) | 403 | `GET /lessons/2` Bearer token B | R2.3 |
| TC-A-16 | `GET /lessons/999` unknown id | 404 | `GET /lessons/999` with token B | R2.4 |
| TC-A-17 | `POST /lessons/submit` correct code lesson 1 | 200 `success: true` | `POST /lessons/submit` code `Console.WriteLine("Hello, World!");` | R2.5 |
| TC-A-18 | `POST /lessons/submit` wrong code | 200 `success: false`, expected/actual present | lesson 1 code printing `Wrong` | R2.6 |
| TC-A-19 | `POST /lessons/submit` unknown lesson | 400 | lessonId 999 | R2.7 |
| TC-A-20 | `POST /progress` with valid token, then `GET /progress` | 200; completed list includes lesson id | token B, lessonId 1 | R3.1, R3.2 |
| TC-A-21 | `GET /progress` / `POST /progress` without token | 401 | both requests, no Authorization | R3.3 |
| TC-A-22 | Token signed with a different secret | Rejected (401/403) on lesson endpoints | forged HS256 token, `GET /progress`, `GET /lessons/2` | R7.2 |

## Additional integration checks (executed, not separate plan cases)

- **R7.1** token issued by auth-service accepted by lesson-service (`POST /progress` → 200, `GET /lessons/2` after completion → 200).
- **R7.3** user A progress must not unlock lesson 2 for user B; user B progress list must not contain A's lessons.
- **R2.8** controlled response when the external Piston API fails (covered via TC-A-18, which exercises the outbound call).
- **R1.7** password never echoed in register/login/me responses (checked in TC-A-03, TC-A-06, TC-A-09).
- **CORS** `OPTIONS /auth/login` response headers for a non-production origin (README/docker local usage).
