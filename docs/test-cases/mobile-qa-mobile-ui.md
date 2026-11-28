# Mobile & UI Test Cases — mobile-qa

Branch: `feature/full-test-cycle` · Date: 2026-11-28
Scope: responsive layout, touch targets, keyboard access, labels and contrast on the pages listed in `docs/test-plan.md` (§4, TC-M-01…TC-M-08), plus supplementary UI/accessibility checks derived from the same requirements (R5, R4.7, R4.9). Test cases only — no product code is changed.

> **Cycle 2 (2026-11-28, branch `feature/full-test-cycle-2`): unchanged case set re-executed as-is** on the same environment; results in `docs/test-reports/mobile-qa-mobile-ui-cycle-2.md`. Two execution notes were added: measure overflow with a fixed 375/320 layout viewport (`isMobile: false`), because Chromium's mobile emulation widens `window.innerWidth` to the overflowing content width; and load each route in a fresh page before measuring form fields, because hash-only navigation can be caught mid-transition.

## Preconditions

- Frontend: `http://localhost:5174` served by `npx vite --config vite.config.qa.js --port 5174 --strictPort` (QA test config, see `docs/test-environment.md`; the Tailwind QA config needed one adjustment — recorded in the report).
- Backends: auth `http://localhost:8180`, lesson `http://localhost:8182` (both healthy, lessons 1–3 seeded).
- Browser: Chromium 159 via Playwright (headless), `deviceScaleFactor: 2`, touch enabled.
- Viewports: **375×667** (primary phone), **320×568** (small phone), **1280×800** (desktop baseline).
- Test accounts: `mobile.qa.*` / `mobile.flow.*` / `mobile.uiflow.*@test.local`, password `Passw0rd!123`.

## Planned cases (from the test plan)

| ID | Case | Steps | Expected | Requirement |
|---|---|---|---|---|
| TC-M-01 | HomePage at 375×667 | Open `#/`, measure `scrollWidth` vs viewport and every element box; screenshot | Usable; no horizontal scroll, no overlapping/clipped controls | R5.1 |
| TC-M-02 | LoginPage at 375×667 | Open `#/login`; inspect field and submit boxes, font sizes, tab to fields | Form fully visible and usable, submit reachable | R5.1, R5.3 |
| TC-M-03 | RegisterPage at 375×667 | Open `#/register`; inspect 5 fields and submit; register one valid account | Form fully visible; registration can be completed | R5.1 |
| TC-M-04 | LessonCardsPage at 375×667 | Log in, open `#/lessons`; inspect card grid and card boxes | Cards stack in one column without overlap | R5.1 |
| TC-M-05 | LessonView at 375×667 | Log in, open `#/lessons/1`; inspect editor size, font size, label, editability | Code area readable and editable on a narrow viewport | R5.4 |
| TC-M-06 | UserPage at 375×667 | Log in, open `#/me`; inspect content after completing/attempting a lesson | Profile and progress readable | R5.1, R4.7 |
| TC-M-07 | Mobile navigation menu | At 375×667, look for a menu control; list header controls and their positions; activate visible links | Navigation collapses into a menu (or equivalent) that opens/closes and works | R5.2 |
| TC-M-08 | Register → login on a mobile viewport | At 375×667, register a new account through the UI, then log in with it | Complete flow usable with touch-size controls and visible feedback | R5.3 |

## Supplementary UI / accessibility cases

| ID | Case | Steps | Expected | Requirement |
|---|---|---|---|---|
| TC-M-09 | Touch target sizes | At 375×667, measure header nav/links, theme toggle, footer icons, form buttons and inputs | Targets ≥ 44×44 px (minimum 24×24 px), no thumb-sized misses | R5.1, WCAG 2.5.5 |
| TC-M-10 | Form field labels | On `#/login` and `#/register`, click each visible label; inspect `labels`, `for`, `id`, `name`, `aria-label` | Clicking a label focuses its field; fields have accessible names | R5.1, WCAG 3.3.2 |
| TC-M-11 | Keyboard access to lesson cards | On `#/lessons` at 1280×800, press Tab repeatedly; try Enter/Space on a card | Every card is focusable and opens with Enter/Space; locked state exposed | R5.1, WCAG 2.1.1 |
| TC-M-12 | Contrast in light and dark theme | Measure computed colours on `#/login`, `#/lessons` (locked cards) and the footer in both themes | Normal text ≥ 4.5:1, large text ≥ 3:1 | R5.1, WCAG 1.4.3 |
| TC-M-13 | Icon-only control names | Inspect theme toggle and ReportBugWidget close button | Both expose a meaningful accessible name (and toggle state) | R4.9, WCAG 4.1.2 |

## Out-of-scope notes

- Payment-Service / Notification-Service do not exist in the repo (test-plan §2).
- Deep accessibility audit and real iOS/Android hardware are not covered; iOS auto-zoom is inferred from font-size < 16 px (#37).
- Code execution is down externally (#40); mobile cases that need a completed lesson (completed-card styling, progress after submit) cannot be reached and are noted, not counted as blocked here.
