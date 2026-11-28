# C-Adventure — Functional QA Report (TC-F-01…TC-F-16)

- Branch: `feature/full-test-cycle`
- Date: 2026-11-28
- Tester: Functional QA
- Cases: `docs/test-cases/functional-qa-tc-f.md`
- Machine-readable results: `docs/test-reports/raw/functional-qa-tc-f.json`
- Target: frontend QA instance `http://localhost:5174`, auth-service `:8180`, lesson-service `:8182`
- Browser: Chromium 1.65.1 (Playwright, headless), 1280×900, fresh context per case

## 1. Summary

| Metric | Value |
|---|---|
| Planned | 16 |
| Executed | 16 |
| Passed | 11 |
| Failed | 4 |
| Blocked | 1 |

Functional behaviour of the SPA is mostly correct **when the API calls get through**: registration and its duplicate/invalid paths, login and its error path, session survival across a reload, lesson submission feedback, sequential unlock, logout and the auth guard all behave as specified. Two areas fail: the product's CORS allow-list makes the app unusable in a real browser on the documented local dev setup (existing issue **#9**), and the router hides the public lesson sample from anonymous visitors (**#44**, new). `UserPage` shows no progress at all (**#1**, existing).

## 2. Environment note — how these results were obtained

Both backends allow only `https://c-adventure.vercel.app` (`CorsConfig` in auth-service and lesson-service). The Vite dev proxy forwards the browser's `Origin`, so with the **stock** proxy every call from `http://localhost:5174` is answered `403 Invalid CORS request`; the same call without an `Origin` header returns 200. That is product defect **#9**, and it was recorded as the result of TC-F-02 (the first case that hits it).

To still judge the rest of the UI, the QA instance's proxy (`frontend/vite.config.qa.js`, a test file, not product code) removes the `Origin`/`Referer` headers on `/auth`, `/lessons` and `/progress`. Every case except TC-F-02 was executed that way. This does not weaken any assertion — it only removes the origin check that #9 is about — and it isolates the remaining functional results from that defect. Cases which depend on a successful auth/lesson call are annotated "(Requires the Origin workaround, see #9)" in the raw results.

The frontend could not be started with the product's own config at all: `frontend/tailwind.config.js` is CommonJS in an ESM package and crashes the dev server on Node 22 (**#39** / **#33**). QA used `frontend/vite.config.qa.js` + `frontend/tailwind.qa.config.cjs` (documented in `docs/test-environment.md`).

## 3. Results per case

| ID | Case | Result | Evidence / defect |
|---|---|---|---|
| TC-F-01 | Open HomePage | **Passed** | HTTP 200, hero + "Talk to us" rendered, 0 console errors, 0 page errors |
| TC-F-02 | Register with valid data | **Failed** | `403 Invalid CORS request` from the stock proxy — **#9**. With the Origin workaround the flow succeeds and redirects to `/#/login` |
| TC-F-03 | Register with used email | **Passed** | Visible "Email already in use", no crash (with Origin workaround, #9) |
| TC-F-04 | Register invalid email / blanks | **Passed** | HTML5 validation blocks submit, 0 requests to `/auth/register`, no success message |
| TC-F-05 | Login valid credentials | **Passed** | JWT in `localStorage`, lands on `/#/me`, header shows first name + Logout (with Origin workaround, #9) |
| TC-F-06 | Login wrong password | **Passed** | "Invalid credentials" shown, no token stored, stays on `/#/login` |
| TC-F-07 | Refresh after login | **Passed** | Token survives the reload, profile still renders from `GET /auth/me` |
| TC-F-08 | LessonCardsPage anonymous | **Failed** | Redirected to `/#/login`; no lesson list, no locked/available distinction — **#44** |
| TC-F-09 | Lesson 1 anonymous | **Failed** | `/#/lessons/1` → `/#/login`, no content/editor, although `GET /lessons/1` is public (200) — **#44** |
| TC-F-10 | Submit correct code (lesson 1) | **Blocked** | Piston API answers `401`; UI shows `Actual: Error when executing code: 401 ...` — **#40** |
| TC-F-11 | Submit wrong code (lesson 1) | **Passed** | "❌ Código incorreto." + `Expected:`/`Actual:` rendered (actual is the execution error from #40) |
| TC-F-12 | Lesson 2 after completing lesson 1 | **Passed** | `POST /progress {lessonId:1}` → 200, `GET /progress` → `[1]`; cards become Completed/Ready/Locked and lesson 2 opens with "Simple Math" |
| TC-F-13 | UserPage shows progress | **Failed** | No progress section on `/#/me`; backend `GET /progress` returns `[1]` — **#1** |
| TC-F-14 | Logout then protected page | **Passed** | Token cleared, `/#/lessons` → `/#/login` |
| TC-F-15 | ReportBugWidget / ContactForm | **Passed** (behaviour recorded) | Widget opens; Send reaches formspree (200) and shows the thank-you message. ContactForm does a native GET submit → page reloads, message lost, no feedback — existing **#27** |
| TC-F-16 | Deep-link protected route logged out | **Passed** | `/#/me` → `/#/login`, no crash |

## 4. Defects

### New in this run

| Issue | Severity | Summary |
|---|---|---|
| [#44](https://github.com/Herbertph/c-adventure/issues/44) | major | Anonymous visitors cannot reach the lesson list or the public lesson 1: the router forces `/login` on `/lessons` and `/lessons/:id`, while `GET /lessons/1` is public (R2.2, R4.5). Fails TC-F-08 and TC-F-09. |

### Existing issues confirmed by these runs

| Issue | Observed in | Note |
|---|---|---|
| [#9](https://github.com/Herbertph/c-adventure/issues/9) | TC-F-02 (root cause of login/lesson failures in the stock setup) | Commented with browser-level evidence: register/login/lessons/progress all `403 Invalid CORS request` through the Vite proxy; without `Origin` they return 200. |
| [#1](https://github.com/Herbertph/c-adventure/issues/1) | TC-F-13 | `/me` shows no progress while `GET /progress` returns `[1]`. |
| [#40](https://github.com/Herbertph/c-adventure/issues/40) | TC-F-10 (blocked), TC-F-11 | Code execution returns `401`; no submission can succeed. |
| [#27](https://github.com/Herbertph/c-adventure/issues/27) | TC-F-15 | Contact form native GET submit: `/#/` becomes `/?#/`, page reloads, content lost. |
| [#2](https://github.com/Herbertph/c-adventure/issues/2) | TC-F-12, TC-F-08 | The card list is hardcoded: "Lesson 1: Hello World / Number to String / Conditionals" while the seeded lessons are "Hello, C# / Simple Math / Text Output". Unlock state works, titles do not match the course data. |
| [#39](https://github.com/Herbertph/c-adventure/issues/39) | environment | Frontend cannot start on Node 22 without the QA config workaround. |

## 5. Observations (not filed as new issues)

- `GET /lessons/999` returns **403**, not 404, and the UI redirects to `/#/lessons`. API contract issue, already tracked as **#17**; the UI handles it cleanly, so no functional defect.
- Registration validates names server-side ("last name must have at least 3 letters") and the form shows the raw field prefix (`lastName: ...`) — already tracked as **#12**.
- The wrong-code path renders the expected/actual block even when the submission failed for an infrastructure reason; strictly speaking the user cannot tell "wrong answer" from "execution is down". Covered by **#40**'s blast radius; worth a UX note when #40 is fixed.
- `ReportBugWidget` reports success for a `200` from Formspree without checking the payload — tracked as **#5**.

## 6. Verdict for the functional scope

**NO-GO** for the browser experience as documented: on the documented local dev setup nothing that needs the API works (CORS, #9) and the public sample lesson is unreachable (access guard, #44). Once the origin allow-list is fixed, the registration/login/session/unlock/logout flows are functional; progress display (#1) and the hardcoded lesson list (#2) remain visible gaps. Code execution is externally blocked (#40) and cannot be validated end-to-end until the product makes the execution backend reachable or configurable.
