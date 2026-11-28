# Mobile & UI Test Report — mobile-qa

Date: 2026-11-28 · Branch: `feature/full-test-cycle`
Test cases: `docs/test-cases/mobile-qa-mobile-ui.md` (TC-M-01…TC-M-08 from the plan + TC-M-09…TC-M-13 supplementary)
Scope: responsive layout at 375×667 and 320×568, desktop baseline 1280×800, touch targets, labels, keyboard access, contrast, icon-button names.

## Environment used

Reused the running environment from `docs/test-environment.md`; nothing was stopped or restarted.

| Service | URL | Check |
|---|---|---|
| auth-service | http://localhost:8180 | `GET /auth/health` → 200 `OK` |
| lesson-service | http://localhost:8182 | `GET /health` → 200 `OK`; `GET /lessons` → 3 seeded lessons |
| frontend (QA instance) | http://localhost:5174 | served by `npx vite --config vite.config.qa.js --port 5174 --strictPort` |
| Piston (external) | https://emkc.org/api/v2/piston/execute | down, 401 (#40) — no mobile case depends on a successful run |

Browser: Chromium 159 (Playwright, headless), touch enabled, DPR 2. Test accounts `mobile.qa.*`, `mobile.flow.*`, `mobile.uiflow.*@test.local` (password `Passw0rd!123`), created only for this run.

### Test-config note (not a product change)

`frontend/tailwind.qa.config.cjs` and `frontend/vite.config.qa.js` exist as local, git-excluded test config (same recipe as `docs/test-environment.md`, "Frontend crash workaround"). The documented copy of `tailwind.config.js` does **not** work as-is: it contains `require('tailwindcss/defaultTheme')`, and Vite's config bundler rejects that as a dynamic require when loading `vite.config.qa.js` (`Error: Dynamic require of ".../tailwindcss/defaultTheme.js" is not supported`). The QA copy inlines the default sans stack instead; with that change the server starts and Tailwind styles render at full fidelity. Automation QA should keep this in mind for any test harness that loads the config.

### CORS defect #9 and the test-config workaround

The first mobile pass ran against the stock Vite proxy and got `403 Invalid CORS request` for login and registration (form shows the error, no token). That is product defect **#9** (both services allow only `https://c-adventure.vercel.app` as Origin). It was fixed for testing only by a QA test-config change: the shared `frontend/vite.config.qa.js` now removes `Origin`/`Referer` on `/auth`, `/lessons` and `/progress` (functional-qa's documented workaround). All API-dependent mobile results after the first pass — including TC-M-08 — were obtained with that workaround active. The defect itself is unchanged in the product and remains open as #9.

## Result summary

| Result | Count |
|---|---|
| Planned | 13 |
| Executed | 13 |
| Passed | 4 |
| Failed | 9 |
| Blocked | 0 |

No case was blocked: the Piston outage (#40) prevents a *successful* submission, but every mobile case listed can be judged without it. Completed-lesson styling and progress-after-submit were therefore not observable.

## Per-case results

| ID | Case | Result | Observed |
|---|---|---|---|
| TC-M-01 | HomePage at 375×667 | **Failed** | Page scrolls horizontally: `scrollWidth` 500 px vs 375 (320×568: 500 vs 320). Header is the only overflowing element; hero, sections and buttons fit. Register/Login/theme toggle start at x=321/404/462 and are off-screen. Issue **#25** |
| TC-M-02 | LoginPage at 375×667 | **Passed** | Card 311 px wide, both inputs 311×42, submit 311×40 fully visible; inputs 16 px (no iOS zoom); empty submit triggers native validation. Label association defect recorded under TC-M-10 (#24) |
| TC-M-03 | RegisterPage at 375×667 | **Passed** | 5 fields 311×42 + submit visible; valid registration through the UI succeeded with the success message. Labels defect #24 |
| TC-M-04 | LessonCardsPage at 375×667 | **Passed** | Cards stack in one column (311×106 each at x=32, y=188/318/448); locked cards render at 50 % opacity (contrast under TC-M-12). Header overflow is global (#25); keyboard access under TC-M-11 (#35) |
| TC-M-05 | LessonView at 375×667 | **Failed** | Layout stacks correctly and the textarea is editable, but it is 263×256 px with `font-size: 14px` and no label/`aria-label` → iOS Safari auto-zoom and unnamed field. Issue **#37** |
| TC-M-06 | UserPage at 375×667 | **Failed** | `#/me` shows only Nome/Sobrenome/Email + two buttons; no progress section and no `/progress` request. Issue **#1** |
| TC-M-07 | Mobile navigation menu | **Failed** | No hamburger/collapsible menu (`header button[aria-expanded]` null, one row at every width); account controls and theme toggle off-screen; logo wraps to two lines at 375 and 320. Issue **#25** |
| TC-M-08 | Register → login on mobile viewport | **Passed** | At 375×667 (with the #9 Origin workaround active in the QA proxy): registration → "Registration successful! Redirecting..." → `#/login` → login → `#/me`, JWT (175 chars) in `localStorage`, no console errors. Invalid short lastName correctly shows "lastName: Last name must have at least 3 letters" |
| TC-M-09 | Touch target sizes | **Failed** | Nav 45×24 / 60×24 / 47×24, Register 62×24, Login 42×24, theme toggle 38×40, footer icons 20×20, form buttons 40 px high, inputs 42 px high. Issue **#38** |
| TC-M-10 | Form field labels | **Failed** | Login/Register inputs: `labels.length 0`, no `id`/`name`/`aria-label`; clicking the "Email" label leaves focus on `BODY`. Issue **#24** |
| TC-M-11 | Keyboard access to lesson cards | **Failed** | 12-step Tab run never reaches a card (logo → nav → user → Logout → toggle → widget → footer → body); cards `role=null`, `tabIndex=-1`; mouse/tap works. Issue **#35** |
| TC-M-12 | Contrast, light and dark theme | **Failed** | Light: primary `#6C63FF` on white = **4.32:1** (needs 4.5), locked-card text 2.18–2.88:1 — issue **#28**. Dark: footer text `rgb(30,41,59)` on black = **1.44:1** — issue **#36** |
| TC-M-13 | Icon-only control names | **Failed** | Theme toggle exposes only "🌙", no `aria-label`/`title`/`aria-pressed`; ReportBugWidget close button exposes only "✕". Issue **#43** (new) |

## Defects and issue actions

| Issue | Title | Action this run |
|---|---|---|
| **#43** | Theme toggle and bug-report close buttons have no accessible name (emoji/glyph only) | **Created** (minor) |
| #25 | Header does not fit phone widths (500–517 px), account controls off-screen | Re-tested, comment with 2026-11-28 measurements; still reproduces |
| #38 | Touch targets below 44×44 px | Re-tested, comment; still reproduces |
| #37 | Code editor 14 px triggers iOS auto-zoom, no accessible label | Re-tested, comment; still reproduces |
| #35 | Lesson cards unreachable by keyboard/screen reader | Re-tested, comment; still reproduces |
| #36 | Dark-theme footer unreadable (1.44:1) | Re-tested, comment; still reproduces |
| #28 | Light-theme contrast below WCAG AA | Re-tested, comment; still reproduces |
| #24 | Login/Register inputs have no associated labels | Re-tested, comment; still reproduces |
| #1 | `/me` does not show progress | Re-tested, comment; still reproduces |
| #14 | ReportBugWidget footer overlap / 320 px clipping | Re-tested, comment; still reproduces (panel x=−24 at 320; fits at 375) |
| #40 | Piston code execution down | Affects only completed-state checks; no mobile case marked blocked |
| #9 | CORS allow-list only accepts the production origin | Commented with the phone-viewport evidence (403 on register/login with the stock proxy; flow passes with the test-config workaround) |

No new issue was filed for the missing mobile menu or header overflow: both are already covered by #25, which was re-verified rather than duplicated.

## Other observations (no separate issue)

- Desktop 1280×800: all five pages render without horizontal scroll or console errors; issues above (#24, #28, #35, #36, #43) also reproduce on desktop.
- Dark-mode toggle is unreachable at 375 because it is off-screen (#25), so a phone user cannot switch theme without scrolling sideways.
- The ReportBug panel (320 px wide) fits at 375 (x=31) but is clipped at 320 (x=−24) — already #14.
- Inputs on the auth pages are 16 px, so they do not trigger iOS auto-zoom; only the textareas (14 px) do (#37).

## Limitations

- Chromium emulation, not real iOS/Android hardware; the iOS auto-zoom conclusion follows directly from the 14 px computed font size.
- The Piston outage (#40) blocks any state that requires a successful submission (completed card styling, progress after submit); those were not scored.
- The full accessibility audit is out of scope (test-plan §2); findings are limited to the obvious, reproducible ones above.

## Mobile-scope recommendation

**NO-GO for mobile** as of this build: on the stock setup nothing that needs the API works in a browser (CORS #9), and additionally the global header makes every page 500–517 px wide at phone sizes, there is no mobile navigation, the code editor auto-zooms on iOS, and the profile page lacks the required progress section. Desktop-only use is largely functional once the origin allow-list is fixed; no mobile case was blocked by the environment.

## Artifacts

- Cases: `docs/test-cases/mobile-qa-mobile-ui.md`
- Raw results: `docs/test-reports/raw/mobile-qa-mobile-ui.json`
- Progress: `docs/test-reports/progress/mobile-qa.json`
