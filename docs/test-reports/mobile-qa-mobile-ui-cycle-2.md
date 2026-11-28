# Mobile & UI Test Report — mobile-qa (cycle 2)

Date: 2026-11-28 · Branch: `feature/full-test-cycle-2` · Re-run on unchanged product code (`main` at `54ec356`)
Test cases: `docs/test-cases/mobile-qa-mobile-ui.md` (TC-M-01…TC-M-08 from the plan + TC-M-09…TC-M-13 supplementary)
Machine-readable results: `docs/test-reports/raw/mobile-qa-mobile-ui-cycle-2.json`
Cycle-1 report: `docs/test-reports/mobile-qa-mobile-ui.md`

## Environment used

Reused the running stack from `docs/test-environment.md`; nothing was stopped.

| Service | URL | Check |
|---|---|---|
| auth-service | http://localhost:8180 | `GET /auth/health` → 200 |
| lesson-service | http://localhost:8182 | `GET /health` → 200; `GET /lessons` → lessons 1–3 |
| frontend (QA instance) | http://localhost:5174 | 200 at start of testing; `/lessons` through the proxy → 200 |

The frontend was down when I started (connection refused) and came up on `:5174` while my own `npx vite --config vite.config.qa.js --port 5174 --strictPort` was starting (my process then exited with "Port 5174 is already in use"). The listening instance (PID 26612) was left running and used for all cases. The QA test config from the environment doc (Tailwind `.cjs` workaround for #39, `Origin`/`Referer` strip for #9) was already in place and is unchanged.

Browser: Chromium 159 via Playwright, headless. Layout viewports **375×667** (primary phone), **320×568** (small phone), **1280×800** (desktop). Fresh context and page load per route. Accounts: `mobile.c2.a.<epoch>@test.local` (progress for lesson 1 seeded through the API), `mobile.c2.ui.<epoch>@test.local` and `mobile.c2.flow.<epoch>@test.local` (registered through the UI). Password `Passw0rd!2026`.

## Result summary

| Result | Count |
|---|---|
| Planned | 13 |
| Executed | 13 |
| Passed | 4 |
| Failed | 9 |
| Blocked | 0 |

**Cycle 2 reproduces cycle 1 exactly: 4 passed / 9 failed / 0 blocked.** No result changed direction, no new symptom appeared, and no new issue was needed. All 11 open issues below were re-verified and commented with cycle-2 measurements.

## Per-case results

| ID | Case | Result | Observed |
|---|---|---|---|
| TC-M-01 | HomePage at 375×667 | **Failed** | `scrollWidth` **500** vs 375; at 320×568 also 500 vs 320. Header only: Register x=320.6–382.5, Login x=404.3–446.1, theme toggle x=462.1–500 are off-screen. Hero, sections and their buttons fit. Issue **#25** |
| TC-M-02 | LoginPage at 375×667 | **Passed** | Card spans the viewport; inputs 311×42 at x=32 with 16 px text (no iOS zoom); submit 311×40 fully visible (y=396–436). Empty submit stopped by native validation. Tab reaches the fields, but stops 1–7 are the (partly off-screen) header controls |
| TC-M-03 | RegisterPage at 375×667 | **Passed** | 5 fields 311×42 (y=252/338/424/510/596); submit 311×40 at y=654 → ~30 px below the fold on a 990 px page, reachable by scrolling. Registration through the UI: "Registration successful! Redirecting..." |
| TC-M-04 | LessonCardsPage at 375×667 | **Passed** | Cards 311×106 at x=32, y=188/318/448 — one column, no overlap; completed card 1 shows the green ring, locked card 3 at 50 % opacity. Only `GET /progress` is called, never `GET /lessons` (**#2**); page is 520 wide because of the header (**#25**) |
| TC-M-05 | LessonView at 375×667 | **Failed** | Textarea 263×256, `font-size: 14px`, no label/`id`/`name`/`aria-label`/placeholder → iOS auto-zoom and an unnamed field. Editable in Chromium. Issue **#37** |
| TC-M-06 | UserPage at 375×667 | **Failed** | `#/me` shows Nome/Sobrenome/Email + "Acessar lições" + "Logout"; **0** requests to `/progress`, no progress element. Issue **#1** |
| TC-M-07 | Mobile navigation menu | **Failed** | `header button[aria-expanded]`/`.hamburger` count **0** at 375 and 320; one header row at every width; account controls and theme toggle off-screen; logo wraps to two lines (96.7×56, line-height 28). Issue **#25** |
| TC-M-08 | Register → login at 375×667 | **Passed** | Register → success message → `#/login` → login → `#/me`, JWT (176 chars) in `localStorage`, no unexpected console errors. Short first name → "firstName: First name must have at least 3 letters". Requires the QA Origin workaround (**#9**) |
| TC-M-09 | Touch target sizes | **Failed** | Header links 44.8×24 / 59.8×24 / 47.2×24, Register 62×24, Login 41.8×24, theme toggle 38×40, footer icons 20×20, inputs 42 high, submit 40 high — 15 controls under 44×44. Issue **#38** |
| TC-M-10 | Form field labels | **Failed** | All 7 inputs (login 2, register 5): `labels.length` 0, no `id`/`name`/`aria-label`/`aria-labelledby`/placeholder; clicking each label leaves focus on `BODY`. Issue **#24** |
| TC-M-11 | Keyboard access to lesson cards | **Failed** | 14-step Tab run at 1280×800 never focuses a card (…→ bug button → footer → BODY → wrap); cards have `role=null`, `tabIndex=-1`, programmatic focus does not stick, no Enter/Space handler; pointer navigation works. Issue **#35** |
| TC-M-12 | Contrast, light and dark theme | **Failed** | Light: primary `#6C63FF` on white **4.32:1** (fails for the 16 px button label and 14 px link), locked card title **2.88:1** (large text, needs 3:1), "Locked" **2.18:1** — issue **#28**. Dark: footer text **1.30:1** (1.44:1 ignoring its 0.8 opacity), footer icon links **1.44:1** — issue **#36** |
| TC-M-13 | Icon-only control names | **Failed** | Theme toggle exposes only "🌙" (no `aria-label`/`title`/`aria-pressed`); ReportBug close button exposes only "✕". The floating "Report a bug" trigger does have `aria-label`. Issue **#43** |

## Defects and issue actions

No GitHub issue was created this cycle: every symptom maps to an open issue listed below, so the existing issues were re-verified and commented with the cycle-2 evidence.

| Issue | Title (short) | Action this run |
|---|---|---|
| **#25** | Header does not fit phone widths; no mobile menu | Commented — logged-out 500 px, logged-in 520 px at 375; still reproduces |
| **#38** | Touch targets below 44×44 | Commented — measurements table; still reproduces |
| **#37** | Code editor 14 px, unnamed | Commented; still reproduces |
| **#35** | Lesson cards not keyboard/screen-reader operable | Commented; still reproduces |
| **#36** | Dark-theme footer 1.30–1.44:1 | Commented; still reproduces |
| **#28** | Light-theme contrast below AA | Commented — 4.32:1 primary, 2.88/2.18 locked card; still reproduces |
| **#24** | Login/Register inputs without labels | Commented; still reproduces |
| **#1** | `/me` does not show progress | Commented; still reproduces |
| **#14** | ReportBug panel clipped at 320 px | Commented — panel x=−24 at 320, fits at 375; still reproduces |
| **#43** | Theme toggle / bug close button unnamed | Commented; still reproduces |
| **#9** | CORS allow-list rejects the local/browser origin | Commented — direct POST with `Origin: http://localhost:5174` → 403, without → 200; mobile auth only works through the QA proxy workaround |
| #2, #40 | Lessons page ignores `GET /lessons`; Piston 401 | Not re-filed; referenced in TC-M-04 and environment notes (owned by Functional/API QA this cycle) |

## Other observations (no separate issue)

- Desktop 1280×800: all five routes render with `scrollWidth` 1280 and no console errors.
- Register submit sits just below the fold at 375×667 (page 990 px tall). Scrolling is expected on a phone, so this is a note, not a defect.
- The ReportBug panel is 320 px wide: `x=−24` at 320 (**#14**), fits at 375 (`x=31`), overlaps footer links at 1280.
- With mobile emulation enabled, Chromium expands the layout viewport to the 500–520 px content width, so `window.innerWidth` alone hides the overflow. The TC-M-01/07 figures above use a fixed 375/320 layout viewport (`isMobile: false`); this is a measurement caveat for whoever automates these cases.

## Limitations

- Chromium emulation, not real iOS/Android hardware; the iOS auto-zoom conclusion follows from the computed 14 px font size.
- No case was blocked: the Piston outage (**#40**) only prevents a successful submission. Completed-card styling was still observable through API-seeded progress.
- Full accessibility audit is out of scope (test-plan §2); findings are limited to obvious, reproducible issues.

## Mobile-scope recommendation

**NO-GO for mobile**, unchanged from cycle 1. Every phone-width page still overflows to 500–520 px because of the global header, there is no mobile menu, the account controls and theme toggle are off-screen, the code editor auto-zooms on iOS and is unlabeled, forms have no field labels, lesson cards are not keyboard-operable, and light/dark contrast misses WCAG AA. Desktop use is unaffected by the layout defects.
