# C-Adventure — Functional Test Cases (browser) — TC-F-01…TC-F-16

Author: Functional QA. Cycle: `feature/full-test-cycle`, 2026-11-28.
Source table: `docs/test-cases.md` (TC-F section). Requirements: `docs/test-requirements.md` (R1–R4).
Environment: `docs/test-environment.md` (frontend QA instance `http://localhost:5174`, auth `:8180`, lesson `:8182`).

## Preconditions (all cases)

1. The local environment is up: auth-service `:8180` (`GET /auth/health` → 200), lesson-service `:8182` (`GET /health` → 200), frontend QA instance `:5174` (see the "QA frontend instance" section of `docs/test-environment.md`).
2. Lesson seed data exists (lessons 1–3, see `docs/test-environment.md`).
3. Browser: Chromium (Playwright 1.65.1, headless) at 1280×900; one fresh browser context per case (clean `localStorage`).
4. Test accounts are created by the cases themselves: `qa.user<timestamp>@test.local` / `Passw0rd!2026`, first name `Quality`, last name `Tester`.
5. Routes are hash-based: `/#/`, `/#/register`, `/#/login`, `/#/me`, `/#/lessons`, `/#/lessons/:id`.

## Result legend

- **Passed** — observed behaviour matches the expected result.
- **Failed** — product defect; a GitHub issue is referenced.
- **Blocked** — the case cannot be judged for a reason outside the product's control (external dependency).

## Cases

### TC-F-01 — Open HomePage (R4.1)

1. Open `http://localhost:5174/`.
2. Wait for the page to settle (network idle).
3. Read the page and the browser console.

Expected: home page renders (hero/course overview, "Talk to us" contact section), header navigation present, no uncaught JS error, no 5xx response.

### TC-F-02 — Register new user with valid data (R4.2, R1.1)

1. Open `/#/register`.
2. Fill `Nome` = `Quality`, `Sobrenome` = `Tester`, `Email` = `qa.user<ts>@test.local`, `Senha` = `Confirmar Senha` = `Passw0rd!2026`.
3. Click `Register`.

Expected: a visible success message, then the app moves to the login page (both are accepted by the case: "routed onward or to login").

### TC-F-03 — Register with already-used email (R1.2)

Precondition: TC-F-02 created the account.
1. Open `/#/register`.
2. Fill the form with the same email and valid data.
3. Click `Register`.

Expected: a visible, user-readable error ("email already in use" and similar); no crash, no success message.

### TC-F-04 — Register with invalid email / blank fields (R1.3)

1. Open `/#/register`.
2. Fill all fields, but `Email` = `not-an-email`; click `Register`.
3. Clear the `Email` field; click `Register`.

Expected: the submit is refused client-side (native HTML5 validation or a rendered field message); **no** `POST /auth/register` request is sent; no success message.

### TC-F-05 — Login with valid credentials (R4.3, R1.4)

Precondition: an existing account.
1. Open `/#/login`; fill the email and password; click `Login`.
2. Wait for the redirect.

Expected: `localStorage.token` holds a JWT, the app lands on `/#/me`, the header shows the first name and `Logout`, and the page shows the account email.

### TC-F-06 — Login with wrong password (R1.4)

1. Open `/#/login`; fill the valid email with password `WrongPassword!999`; click `Login`.

Expected: a visible error in the form, no token in `localStorage`, stay on `/#/login`.

### TC-F-07 — Refresh page after login (R4.4)

1. Log in (TC-F-05).
2. Navigate to `/#/me`, then reload the browser page.
3. Wait for the API calls to finish.

Expected: the session survives — the token is still stored and the page still shows the account data from `GET /auth/me` (no bounce to login).

### TC-F-08 — LessonCardsPage as anonymous (R4.5, R2.2)

1. In a clean context (no token), open `/#/lessons`.

Expected: the lesson list renders; lesson 1 is shown as available, lessons 2–3 are visibly locked (or a clear access-denied state per lesson).

### TC-F-09 — Open lesson 1 as anonymous (R2.2)

1. In a clean context, open `/#/lessons/1`.

Expected: lesson 1 content ("Hello, C#") and the code editor are visible and the `RUN` action is available, because lesson 1 is the public sample.

### TC-F-10 — Submit correct code for lesson 1 (R4.6, R2.5)

Precondition: logged in.
1. Open `/#/lessons/1`.
2. Put `Console.WriteLine("Hello, World!");` in the editor; click `RUN`.

Expected: a success state ("Código correto!"), i.e. `success: true` from the API. Blocked externally today — see `#40`.

### TC-F-11 — Submit wrong code for lesson 1 (R4.6, R2.6)

1. Log in; open `/#/lessons/1`.
2. Put `Console.WriteLine("definitely not hello");` in the editor; click `RUN`.

Expected: a failure state, with `Expected:` and `Actual:` values visible.

### TC-F-12 — Open lesson 2 right after completing lesson 1 (R3.4)

Precondition: logged in, lesson 1 not completed.
1. Open `/#/lessons` and note the card states.
2. Complete lesson 1. (Correct submissions are blocked by `#40`, so completion is recorded with `POST /progress {"lessonId":1}`, which is exactly what `LessonView.runCode` does after a successful submission.)
3. Reload `/#/lessons`, then click the lesson 2 card.

Expected: lesson 1 shows `Completed`, lesson 2 is no longer locked, and clicking it opens `/#/lessons/2` with lesson 2 content.

### TC-F-13 — UserPage shows progress after completing a lesson (R4.7, R3.2)

Precondition: logged in, lesson 1 completed.
1. Open `/#/me`.
2. Also call `GET /progress` with the stored token for reference.

Expected: the page shows the user's progress consistent with the completed lessons (lesson 1 completed).

### TC-F-14 — Logout then open a protected page (R4.8)

1. Log in; open `/#/me`; click `Logout` in the header.
2. Open `/#/lessons`.

Expected: `localStorage.token` is removed and the protected route redirects to `/#/login` (or denies cleanly).

### TC-F-15 — ReportBugWidget and ContactForm (R4.9)

1. Open `/`.
2. Click the floating `!` (`Report a bug`) button; check that the panel opens; close it.
3. In the "Talk to us" section, fill name/email/message and click `Send message`; observe the URL and the page after the submit.

Expected: both components render. Submit behaviour is recorded (functioning or a non-functional finding).

### TC-F-16 — Deep-link to protected route while logged out (R4.10)

1. In a clean context, open `/#/me`.

Expected: no crash; a redirect to login or a clear message.
