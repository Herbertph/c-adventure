# C-Adventure — Full Test Cycle Plan

Branch: `feature/full-test-cycle`
Date: 2026-11-28
Requested by: Herbert (product owner) — "Do a full test cycle"

## 1. What is being tested

C-Adventure is an interactive C# course platform:

- **Frontend** — Vue 3 SPA (Vite, Pinia, vue-router, Axios), pages: HomePage, RegisterPage, LoginPage, LessonCardsPage, LessonView, UserPage.
- **auth-service** — Spring Boot (Java 17), `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `GET /auth/health`. JWT (HS256, subject = email). Dev profile uses in-memory H2.
- **lesson-service** — Spring Boot (Java 17), `GET /lessons`, `GET /lessons/{id}`, `POST /lessons/submit`, `POST /progress`, `GET /progress`, `GET /health`. Code execution is delegated to the **external Piston API** (`https://emkc.org/api/v2/piston/execute`).

## 2. Scope

### In scope
- Authentication flows: registration, login, logout, `GET /auth/me`, validation, duplicate email, wrong credentials, invalid/tampered/expired tokens.
- Lesson access rules: list, detail, lesson 1 public, sequential unlock (lesson N requires lesson N-1 completed), 401/403 paths.
- Code submission: correct code passes, wrong output fails, unknown lesson, behavior when the external execution API is unavailable/rate-limited.
- Progress tracking: mark completed, list completed, unauthenticated access denied.
- Frontend UI: all pages, forms with valid/invalid input, navigation, error feedback, ReportBugWidget and ContactForm behavior.
- Responsive/mobile rendering of the main pages.
- End-to-end critical paths (register → login → lesson 1 → submit correct code → progress → lesson 2 unlocked).
- API security basics: unauthenticated access to protected endpoints, forged/unsigned tokens, cross-service JWT acceptance.
- Consistency of README-documented endpoints vs. actually implemented endpoints.

### Out of scope
- **Payment-Service** and **Notification-Service** — documented as "In Development"; they do not exist in the repository yet.
- Railway/production deployment itself; we test a local environment.
- Load, performance and penetration testing.
- Full accessibility audit (only obvious blocking issues are reported).

## 3. High-risk areas (from code reading, to be confirmed by testing)

1. **Sequential unlock logic** — `GET /lessons/{id}` hardcodes lesson 1 as public; lesson N (N ≥ 2) requires `hasCompleted(userId, N-1)`. Edge cases: lesson 2 without completing 1 (expect 403), out-of-range IDs, deleted lessons.
2. **Cross-service JWT** — lesson-service must accept tokens signed by auth-service (same `JWT_SECRET`). A mismatch breaks all authenticated lesson features.
3. **Progress identity** — progress is keyed by the email from the JWT (`authentication.getName()`); progress from different sessions/users must not mix.
4. **Code execution dependency** — Piston is an external free-tier API (rate limits, availability). `POST /lessons/submit` is `permitAll` at the security layer, so it is also an unauthenticated entry point that triggers outbound calls.
5. **Docker path is broken** — `lesson-service/dockerfile` (lowercase name) does `COPY target/*.jar` of a jar that is never built/committed, so `docker compose up` cannot build lesson-service. Verified during environment setup; fix belongs to the client.
6. **CORS hardcoding** — auth-service OPTIONS handlers hardcode `https://c-adventure.vercel.app` as the allowed origin; local browser access works only through the Vite dev proxy.
7. **No lesson seed data** — a fresh database has no lessons; the app cannot demonstrate any lesson flow without manual seeding.
8. **Frontend error handling** — API failures (network, 401/403) may not surface user-visible messages.

## 4. Test approach

| Member | Focus | Case IDs |
|---|---|---|
| Functional QA | UI flows in the browser against the local environment | TC-F-01…TC-F-16 |
| API QA | REST endpoints, validation, security, cross-service JWT | TC-A-01…TC-A-22 |
| Mobile & UI QA | Responsive layouts, small-screen usability | TC-M-01…TC-M-08 |
| Automation QA | Playwright e2e critical path + API test code + seed fixture | TC-E-01…TC-E-10 |
| Regression QA | Full-suite re-run, flakiness pass (Piston dependency) | TC-R-01…TC-R-06 |

Case details are specified in `docs/test-cases.md`.

## 5. Environment

See `docs/test-environment.md`. Summary: Postgres containers (`auth-db` on 127.0.0.1:5434, `lesson-db` on 127.0.0.1:15433), backend services run locally via Maven (auth :8080 with H2 dev profile, lesson :8082), frontend via Vite dev server on :5173 with API proxy. Test values live in the local (gitignored) `.env`.

## 6. Definition of done

- Every listed test case executed with a recorded result (passed / failed / blocked).
- Each failure has a GitHub issue filed on `Herbertph/c-adventure` with repro steps and severity.
- Both report files exist: `docs/test-reports/<slug>.md` and `docs/test-reports/<slug>.results.json` (schema v1, real counts only).
- Release recommendation given: GO / GO WITH RESERVATIONS / NO-GO.

## 7. Bug handling

Defects are GitHub issues for the client. Nobody on the QA team fixes product code. Severity scale: **critical** (blocks core flow / data loss / security hole), **major** (core flow broken with workaround or wrong behavior in main feature), **minor** (cosmetic, docs drift, non-blocking UX).
