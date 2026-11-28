# C-Adventure — Requirements Under Test

Behavior expectations derived from the README, the code, and standard course-platform behavior. Tests verify these; deviations are defects (or, where the README overstates the system, documentation drift).

## R1. Authentication (auth-service)

- **R1.1** `POST /auth/register` with a valid email, name and password creates the user and returns success.
- **R1.2** Registering with an already-used email fails with a clear client error (409/400), not a 500.
- **R1.3** Registering with malformed input (bad email, blank fields) returns client-side validation errors (400).
- **R1.4** `POST /auth/login` with correct credentials returns a JWT; wrong password or unknown email fails with 401/403 and no token.
- **R1.5** `GET /auth/me` with `Authorization: Bearer <valid token>` returns the user's details; without a token or with a garbage token it is rejected (401/403).
- **R1.6** `GET /auth/health` returns 200 without authentication.
- **R1.7** Passwords are not stored or returned in plain text (register/me responses never contain the password).

## R2. Lessons (lesson-service)

- **R2.1** `GET /lessons` returns the list of lessons without authentication.
- **R2.2** `GET /lessons/1` is publicly accessible (lesson 1 is the free sample).
- **R2.3** `GET /lessons/{id}` for id ≥ 2 requires a valid JWT **and** completion of lesson id−1; otherwise 401 (no token) / 403 (token valid, prerequisite missing).
- **R2.4** Unknown lesson id → 404.
- **R2.5** `POST /lessons/submit` executes the submitted C# code and compares its output to the lesson's `expectedOutput`, returning `{success, expected, actual}`.
- **R2.6** Submitting code whose output matches (case-insensitive, trimmed) returns `success: true`; different output returns `success: false`.
- **R2.7** Submitting for an unknown lesson id → 400.
- **R2.8** If the external execution API is unreachable, the API responds in a controlled way (error message in `actual`), not a 500 stack trace.

## R3. Progress (lesson-service)

- **R3.1** `POST /progress` with a valid JWT marks the lesson completed for the token's user (email) and returns 200.
- **R3.2** `GET /progress` with a valid JWT returns that user's completed lesson ids; other users' progress is not returned.
- **R3.3** `POST /progress` or `GET /progress` without/with an invalid token → 401.
- **R3.4** Completing lesson N unlocks lesson N+1 (link between R3 and R2.3).

## R4. Frontend (Vue SPA on :5173)

- **R4.1** HomePage renders with course overview; navigation links work.
- **R4.2** RegisterPage creates an account and routes the user into the app (or to login) with visible success feedback.
- **R4.3** LoginPage logs in with valid credentials; invalid credentials show a user-readable error, not a blank screen or console-only failure.
- **R4.4** After login, the token is stored and attached to API calls; page refresh keeps the session usable.
- **R4.5** LessonCardsPage lists lessons; locked lessons are visibly distinguished from unlocked ones.
- **R4.6** LessonView shows lesson content, an editable code area, and a submit action; a correct submission shows success and a wrong one shows the mismatch.
- **R4.7** UserPage shows profile/progress consistent with completed lessons.
- **R4.8** Logout clears the session; protected pages then refuse access or redirect.
- **R4.9** ReportBugWidget / ContactForm render and submit (or clearly state they are non-functional — file as finding either way).
- **R4.10** Direct navigation to a protected route while logged out does not crash the app (redirect or message).

## R5. Responsive / Mobile

- **R5.1** Main pages (Home, Login, Register, Lessons, LessonView, User) are usable at 375×667 without horizontal scrolling or overlapping controls.
- **R5.2** Navigation collapses into a mobile menu (or equivalent usable pattern) on small screens.
- **R5.3** Forms remain usable on touch-size viewports (no clipped submit buttons).
- **R5.4** LessonView code area remains readable/editable on a narrow viewport.

## R6. Documentation consistency

- **R6.1** README-documented endpoints that do not exist (admin `POST/PUT/DELETE /lessons`, `POST /execute`, `GET /progress/{userId}`) are reported as documentation drift (minor).
- **R6.2** Setup instructions ("run services individually", Docker Compose) work as written or the gap is reported (lesson-service image cannot build — expected major environment finding).

## Cross-service integration

- **R7.1** A token issued by auth-service is accepted by lesson-service for the same user email.
- **R7.2** A token signed with a different secret is rejected by lesson-service.
- **R7.3** One user's progress never affects another user's unlock state.
