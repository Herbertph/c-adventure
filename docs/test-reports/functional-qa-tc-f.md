# C-Adventure — Functional QA Report (TC-F-01…TC-F-16) — Cycle 2

- Branch: `feature/full-test-cycle-2` (code unchanged since cycle 1)
- Date: 2026-11-28
- Tester: Functional QA
- Cases: `docs/test-cases/functional-qa-tc-f.md`
- Machine-readable results: `docs/test-reports/raw/functional-qa-tc-f.json`
- Target: frontend QA instance `http://localhost:5174`, auth-service `:8180`, lesson-service `:8182`
- Browser: Chromium 1.65.1 (Playwright, headless), 1280×900, fresh context per case
- Test account created by the run: `qa.user1795867427635@test.local` / `Passw0rd!2026` (Quality Tester)

## 1. Summary

| Metric | Value |
|---|---|
| Planned | 16 |
| Executed | 16 |
| Passed | 11 |
| Failed | 4 |
| Blocked | 1 |

Cycle 2 reproduces cycle 1 exactly: the same 16 cases, the same 4 failures mapped to already-open issues, the same single external blocker. **No new defect was found, and no issue was filed.**

- Registration (duplicate/invalid paths included), login, session-across-reload, lesson submission feedback, sequential unlock, logout and the auth guard all behave as specified once the API calls get through.
- Failures: CORS allow-list blocks the SPA on the documented setup (**#9**, TC-F-02); anonymous visitors cannot reach the lesson list or the public lesson 1 (**#44**, TC-F-08/09); `UserPage` shows no progress (**#1**, TC-F-13).
- Blocked: successful code submission cannot be produced because the hardcoded public Piston API answers `401` (**#40**, TC-F-10).

### Count difference vs. the cycle-1 baseline quoted in the handoff

The handoff quotes 12 passed / 3 failed / 1 blocked; the cycle-1 detailed report and its raw JSON say 11 / 4 / 1, and this run also measures **11 / 4 / 1**. The one case behind the difference is TC-F-02: the registration *flow* works when the QA-only `Origin` strip is applied, but the case as written (a real browser on the documented local setup, no test workaround) fails on **#9** — verified again at browser level this run. Both readings are defensible; the tables below use the strict one (failed in the product's documented configuration).

## 2. Environment note — how these results were obtained

The frontend QA instance was **down at the start of this run** (`curl :5174/` → connection failure, no listener on the port) while both backends were healthy. It was restarted with the documented command, no product files touched:

```bash
cd frontend
npx vite --config vite.config.qa.js --port 5174 --strictPort   # PID 26612 this run
```

Verified after start: `/` 200, `/src/style.css` 200, `/auth/health` 200 through the proxy, `/lessons` 200 with 3 lessons.

`frontend/vite.config.qa.js` (local test config, not product code) proxies to :8180/:8182 and removes `Origin`/`Referer` — the QA-only workaround for the CORS defect **#9**. All cases except the stock-config part of TC-F-02 ran through that workaround. This does not weaken an assertion: the origin check that #9 is about is exercised explicitly in TC-F-02, and every other case only needs the API calls to reach the services.

`#9` re-confirmed directly this run, so the workaround is still necessary, not obsolete:

- `OPTIONS /auth/register` with `Origin: http://localhost:5174` → **403** (no `Access-Control-Allow-Origin`).
- `POST /auth/register` with the same `Origin` → **403**; the identical body **without** `Origin` → **200** "User registered successfully".
- In the browser: `fetch('http://localhost:8180/auth/register', …)` from the SPA origin → blocked by CORS policy (`TypeError: Failed to fetch`).

The product's own frontend config still cannot be used on Node 22 (**#39**); the QA config from `docs/test-environment.md` was used.

## 3. Results per case

| ID | Case | Result | Evidence / defect |
|---|---|---|---|
| TC-F-01 | Open HomePage | **Passed** | HTTP 200, hero `Unlock your Inner Code!`, "Talk to us" section rendered, 0 console errors, 0 page errors, no API call needed |
| TC-F-02 | Register with valid data | **Failed** | Browser-to-`:8180` register blocked by the CORS policy (no `Access-Control-Allow-Origin`) — **#9**; with the QA `Origin` strip the flow works (`POST /auth/register` 200, "Registration successful! Redirecting...", lands on `/#/login`) |
| TC-F-03 | Register with used email | **Passed** | `POST /auth/register` 400, visible "Email already in use", no success message, no crash |
| TC-F-04 | Register invalid email / blanks | **Passed** | Native validation messages ("Please include an '@'…", "Please fill out this field."); **0** `/auth/register` requests on both attempts; no success message |
| TC-F-05 | Login valid credentials | **Passed** | `POST /auth/login` 200; 165-char 3-part JWT in `localStorage`; lands on `/#/me`; header shows "Quality / Logout"; email rendered |
| TC-F-06 | Login wrong password | **Passed** | Visible "Invalid credentials", no token stored, stays on `/#/login` (HTTP status is 400 instead of 401 — **#41**, API-level) |
| TC-F-07 | Refresh after login | **Passed** | Token survives the reload, `GET /auth/me` 200 after reload, account email still rendered, no bounce to login |
| TC-F-08 | LessonCardsPage anonymous | **Failed** | `/#/lessons` → `/#/login`; no list, no locked/available distinction, no `/lessons` or `/progress` call — **#44** |
| TC-F-09 | Open lesson 1 anonymous | **Failed** | `/#/lessons/1` → `/#/login`; 0 textareas, 0 `RUN` buttons, no "Hello, C#" content, although `GET /lessons/1` is public (200) — **#44** |
| TC-F-10 | Submit correct code (lesson 1) | **Blocked** | `POST /lessons/submit` 200 `success:false`; UI shows `Actual: Error when executing code: 401 Unauthorized on POST …piston/execute` — external blocker **#40** |
| TC-F-11 | Submit wrong code (lesson 1) | **Passed** | "❌ Código incorreto." plus `Expected: Hello, World!` / `Actual: …401…` block rendered |
| TC-F-12 | Lesson 2 after completing lesson 1 | **Passed** | `POST /progress {lessonId:1}` 200 → `GET /progress` `[1]`; cards become Completed / Ready / Locked; lesson 2 opens at `/#/lessons/2` with "Simple Math" (card titles are still the hardcoded set — **#2**) |
| TC-F-13 | UserPage shows progress | **Failed** | `/#/me` renders only Nome/Sobrenome/Email + buttons; no progress section, while `GET /progress` 200 returns `[1]` — **#1** |
| TC-F-14 | Logout then protected page | **Passed** | `localStorage.token` null after Logout; `/#/lessons` → `/#/login` |
| TC-F-15 | ReportBugWidget / ContactForm | **Passed** (behaviour recorded) | Widget opens, `POST https://formspree.io/f/xpqqzaja` → 200, "Thank you! Your report was sent."; ContactForm does a native GET submit → URL becomes `/#/?`-style `http://localhost:5174/?#/`, message lost, no feedback — recorded, existing **#27** |
| TC-F-16 | Deep-link protected route logged out | **Passed** | `/#/me` → `/#/login`, no crash, no console/page error |

## 4. Defects

No new issue was filed. All four failures and the blocker map to existing open issues:

| Issue | Severity | Observed in | Note |
|---|---|---|---|
| [#9](https://github.com/Herbertph/c-adventure/issues/9) | major | TC-F-02 | Re-confirmed at browser level: `Origin: http://localhost:5174` → 403 on preflight and POST; no `Origin` → 200 |
| [#44](https://github.com/Herbertph/c-adventure/issues/44) | major | TC-F-08, TC-F-09 | Router guard still forces `/login` on `/lessons` and `/lessons/:id` although lesson 1 is public (R2.2, R4.5) |
| [#1](https://github.com/Herbertph/c-adventure/issues/1) | major | TC-F-13 | `/me` has no progress section; progress API returns the completed id |
| [#40](https://github.com/Herbertph/c-adventure/issues/40) | critical | TC-F-10 (blocked), TC-F-11 | Piston `401` unchanged; submit can never return `success:true` |

Also observed, all already tracked: hardcoded lesson titles on the cards (**#2**, TC-F-12), contact-form native GET submit (**#27**, TC-F-15), login failure HTTP status 400 (**#41**, TC-F-06), frontend unusable with the product config on Node 22 (**#39**, environment).

## 5. Observations (not filed)

- The wrong-code path renders the `Expected:`/`Actual:` block even when the submission failed for an infrastructure reason, so a user cannot tell "wrong answer" from "execution is down" (blast radius of **#40**).
- `UserPage` still shows no "completed lessons" indicator even though the unlock logic in `LessonCardsPage` correctly uses `GET /progress`; this is a UI gap, not an API gap (**#1**).
- The lesson cards render their own hardcoded titles even though the API returns the seeded titles; the unlock state is correct, the labels are not (**#2**).

## 6. Verdict for the functional scope

**NO-GO**, unchanged from cycle 1. On the documented setup the SPA still cannot register or log in (CORS, **#9**), the free-lesson funnel is still blocked (**#44**), progress is still invisible on `/me` (**#1**), and code execution is still dead (**#40**, external). Everything else in the functional scope behaves as specified and is stable across two cycles on identical code.
