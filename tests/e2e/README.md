# C-Adventure — automated test suite (QA)

Playwright suite for TC-E-01…TC-E-10 (`docs/test-cases.md`). It is test code only; no product file is changed.

## Requirements

- Backends running as described in `docs/test-environment.md` (auth :8180, lesson :8182, seeded `lesson_qa`).
- Frontend QA config `frontend/vite.config.qa.js` + `frontend/tailwind.qa.config.cjs` present (local, untracked).
- Node 20+ and Docker (only for the seed check, which uses `docker exec lesson-db psql`).

## Run

```bash
cd tests/e2e
npm ci
npx playwright test                 # everything (starts the SPA on :5174 if it is down)
npx playwright test --project=api   # API-only
npx playwright test --project=ui -g "TC-E-01"
```

Overrides: `QA_UI_URL`, `QA_AUTH_URL`, `QA_LESSON_URL`.

## Conventions

- Every run creates new accounts `qa.e2e.<...>@test.local`; nothing is deleted and no human-owned data is touched.
- `retries: 0` on purpose: a flaky test must be visible, not hidden.
- `tests/known-issues.spec.js` holds strict checks for open defects marked `test.fail()` with the issue number. They count as expected failures while the issue is open; when a fix lands they fail as unexpected passes — remove the marker then.
- The submit path is stubbed only where code execution is externally blocked (#40); everything else runs against the real services.
- `fixtures/seed-lessons.sql` is the 3-lesson seed. The test only applies it inside a transaction that is rolled back; `scripts/apply-seed.sh` applies it for real (destructive).
