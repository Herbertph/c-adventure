# C-Adventure — Test Cases

Preconditions for all cases: local environment from `docs/test-environment.md` is running (frontend :5173, auth :8080, lesson :8082). Test accounts use `qa.user<N>+<timestamp>@test.local` style emails. Lesson seed data exists (see seed fixture).

## Functional (browser) — TC-F

| ID | Case | Expected | Requirement |
|---|---|---|---|
| TC-F-01 | Open HomePage | Page renders with course overview, no console errors | R4.1 |
| TC-F-02 | Register new user with valid data | Success feedback; user routed onward or to login | R4.2, R1.1 |
| TC-F-03 | Register with already-used email | Visible user-readable error, no crash | R1.2 |
| TC-F-04 | Register with invalid email / blank fields | Field-level validation messages; request not sent or 400 handled | R1.3 |
| TC-F-05 | Login with valid credentials | Logged in, token stored, redirected to lessons/app | R4.3, R1.4 |
| TC-F-06 | Login with wrong password | Visible error message, no token stored | R1.4 |
| TC-F-07 | Refresh page after login | Session survives; authenticated views still work | R4.4 |
| TC-F-08 | LessonCardsPage as anonymous | Lesson 1 shown as accessible; later lessons shown locked or access-denied | R4.5, R2.2 |
| TC-F-09 | Open Lesson 1 as anonymous | Content + code editor visible; can submit code | R2.2 |
| TC-F-10 | Submit correct code for lesson 1 | Success state shown (from `success: true`) | R4.6, R2.5 |
| TC-F-11 | Submit wrong code for lesson 1 | Failure state with expected vs actual visible | R4.6, R2.6 |
| TC-F-12 | Open lesson 2 right after completing lesson 1 | Lesson 2 accessible | R3.4 |
| TC-F-13 | UserPage shows progress after completing a lesson | Progress reflects completed lesson ids | R4.7, R3.2 |
| TC-F-14 | Logout then open a protected page | Session cleared; protected page redirects or denies cleanly | R4.8 |
| TC-F-15 | ReportBugWidget and ContactForm | Render; submit behavior recorded (or non-functional finding) | R4.9 |
| TC-F-16 | Deep-link to protected route while logged out | No crash; redirect or message | R4.10 |

## API (auth + lesson) — TC-A

| ID | Case | Expected | Requirement |
|---|---|---|---|
| TC-A-01 | `GET /auth/health` | 200 | R1.6 |
| TC-A-02 | `GET /health` (lesson) | 200 | R2 |
| TC-A-03 | Register valid user | 200 success message | R1.1 |
| TC-A-04 | Register duplicate email | 4xx with clear message (not 500) | R1.2 |
| TC-A-05 | Register invalid email / blank fields | 400 validation error | R1.3 |
| TC-A-06 | Login correct credentials | 200 + JWT string | R1.4 |
| TC-A-07 | Login wrong password | 401/403, no token | R1.4 |
| TC-A-08 | Login unknown email | 401/403, no token | R1.4 |
| TC-A-09 | `GET /auth/me` with valid token | 200 + user details, no password field | R1.5, R1.7 |
| TC-A-10 | `GET /auth/me` without token | 401/403 | R1.5 |
| TC-A-11 | `GET /auth/me` with tampered token | 401/403 | R1.5 |
| TC-A-12 | `GET /lessons` anonymous | 200 + lesson list | R2.1 |
| TC-A-13 | `GET /lessons/1` anonymous | 200 | R2.2 |
| TC-A-14 | `GET /lessons/2` anonymous | 401 | R2.3 |
| TC-A-15 | `GET /lessons/2` with valid token, lesson 1 not completed | 403 | R2.3 |
| TC-A-16 | `GET /lessons/999` (unknown id) | 404 | R2.4 |
| TC-A-17 | `POST /lessons/submit` correct code (lesson 1) | 200 `success: true` | R2.5 |
| TC-A-18 | `POST /lessons/submit` wrong code | 200 `success: false`, expected/actual present | R2.6 |
| TC-A-19 | `POST /lessons/submit` unknown lesson | 400 | R2.7 |
| TC-A-20 | `POST /progress` with valid token | 200; then `GET /progress` includes lesson id | R3.1, R3.2 |
| TC-A-21 | `GET /progress` / `POST /progress` without token | 401 | R3.3 |
| TC-A-22 | Token signed with different secret against lesson endpoints | Rejected (401/403) | R7.2 |

## Mobile & UI — TC-M

| ID | Case | Expected | Requirement |
|---|---|---|---|
| TC-M-01 | HomePage at 375×667 | Usable, no horizontal scroll/overlap | R5.1 |
| TC-M-02 | LoginPage at 375×667 | Form usable, submit visible | R5.1, R5.3 |
| TC-M-03 | RegisterPage at 375×667 | Form usable | R5.1 |
| TC-M-04 | LessonCardsPage at 375×667 | Cards stack correctly | R5.1 |
| TC-M-05 | LessonView at 375×667 | Code area readable/editable | R5.4 |
| TC-M-06 | UserPage at 375×667 | Progress readable | R5.1 |
| TC-M-07 | Mobile navigation menu | Opens/closes, links work | R5.2 |
| TC-M-08 | Register→login flow on mobile viewport | Complete flow usable on touch viewport | R5.3 |

## Automation (e2e + API code) — TC-E

| ID | Case | Expected | Requirement |
|---|---|---|---|
| TC-E-01 | Playwright: register → login → lesson 1 → submit correct code | Full critical path green | R4, R2.5 |
| TC-E-02 | Playwright: complete lesson 1 → lesson 2 unlocked | Unlock works through the UI | R3.4 |
| TC-E-03 | Playwright: wrong credentials show error | Error surfaced | R4.3 |
| TC-E-04 | Playwright: anonymous cannot open lesson 2 | Denied in UI | R2.3 |
| TC-E-05 | API test: auth register/login/me round-trip | Green | R1 |
| TC-E-06 | API test: lessons/progress security checks (no token → 401, wrong secret → rejected) | Green | R2.3, R3.3, R7.2 |
| TC-E-07 | Seed fixture loads lessons into a clean DB | Lessons present after seeding | R2.1 |
| TC-E-08 | Tests pass twice consecutively (no order dependence) | Stable green | Regression readiness |
| TC-E-09 | Tests isolated from real user data (test-only accounts) | No real-data collisions | Safety |
| TC-E-10 | README commands verified (`docker compose up`, `mvnw spring-boot:run`) | Works or documented gap | R6.2 |

## Regression — TC-R

| ID | Case | Expected |
|---|---|---|
| TC-R-01 | Re-run full functional set after all fixes/findings | No new failures |
| TC-R-02 | Re-run full API set | No new failures |
| TC-R-03 | Run code-execution cases 5× to gauge flakiness (external API) | Consistent results; flakiness quantified |
| TC-R-04 | Re-run e2e critical path | Stable |
| TC-R-05 | Recheck each filed issue against current build | Status confirmed (open / still repros) |
| TC-R-06 | Cross-service JWT re-verified after any environment change | Still consistent |
