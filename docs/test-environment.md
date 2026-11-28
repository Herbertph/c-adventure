# C-Adventure — QA Test Environment

Prepared by QA Manager on 2026-11-28. All values below are local test values, no real secrets.

## Cycle 2 restart notes (2026-11-28, by QA Manager)

The cycle-1 teardown removed the untracked local files. Before re-running, these were recreated (all local-only, listed in `.git/info/exclude`):

- `.env` (repo root) — `AUTH_DB_PASSWORD=qa-auth-pass-2026`, `LESSON_DB_PASSWORD=qa-lesson-pass-2026` (passwords were reset in the existing volumes to these values on cycle 1; verified with `ALTER USER`).
- `docker-compose.override.yml` — **required**, publishes the DB host ports used by the locally-run backends:
  - `auth-db` → `5434:5432`, `lesson-db` → `15433:5432`. Without it the Spring apps fail with `Connection to 127.0.0.1:<port> refused` (the base `docker-compose.yml` publishes no DB ports).
- `frontend/tailwind.qa.config.cjs` + `frontend/vite.config.qa.js` — see "Frontend crash workaround" and "Origin strip" below.
- `frontend/node_modules` — reinstalled with `npm ci`.

Verified after restart: `auth_qa` and `lesson_qa` still hold the seed lessons 1–3 (`Hello, C#`, `Simple Math`, `Text Output`); no re-seed needed.

Start order used: Docker Desktop → `docker compose up -d auth-db lesson-db` → backends via the commands below → frontend QA instance.

**Stopped after cycle-2 delivery (2026-11-28):** Vite (:5174) and both Java backends (:8180, :8182) killed by PID; `docker compose down` (volumes kept).


## Layout (all local)

| Component | Address | How it runs |
|---|---|---|
| auth-db (Postgres 15) | 127.0.0.1:5434 | Docker Compose service `auth-db` (host port from `docker-compose.override.yml`) |
| lesson-db (Postgres 15) | 127.0.0.1:15433 | Docker Compose service `lesson-db` (host port from `docker-compose.override.yml`) |
| auth-service | http://localhost:8180 | `mvnw spring-boot:run` locally, dev profile + env overrides (see below) |
| lesson-service | http://localhost:8182 | `mvnw spring-boot:run` locally, dev profile + env overrides (see below) |
| frontend (QA instance) | http://localhost:5174 | `npm run dev` locally — **needs the QA vite config, see "Frontend proxy" below** |
| External: Piston API | https://emkc.org/api/v2/piston/execute | **Whitelist-only since 2026-02-15 — returns 401. Code execution cannot succeed. See "Known blockers".** |

## Why these ports

- 8080 is occupied by a local Apache (`httpd.exe`, PID 5052) — do not stop it.
- 5173 is occupied by a pre-existing Node dev server (PID 33892) serving this same app — do not stop it.
- Windows reserves TCP ranges 17870–18469, 50000–50059 and others (`netsh interface ipv4 show excludedportrange protocol=tcp`); 5433 and 18080–18082 fall inside reservations and cannot be bound. That is why 5434/15433/8180/8182/5174 are used.

## Databases

The compose volumes existed from earlier runs with unknown passwords. Passwords were reset (not data deleted) and **separate clean QA databases were created**:

- `auth_qa` on auth-db — user `auth_user` / password `qa-auth-pass-2026`
- `lesson_qa` on lesson-db — user `cadventure` / password `qa-lesson-pass-2026`

The compose-declared databases (`auth_db`, `cadventure_lessons`) were left untouched. Hibernate `ddl-auto=update` created the tables in the QA databases on first start.

## Starting the backends (from the repo root, bash syntax)

```bash
# auth-service (port 8180)
cd auth-service
SPRING_DATASOURCE_URL="jdbc:postgresql://127.0.0.1:5434/auth_qa" \
SPRING_DATASOURCE_USERNAME=auth_user \
SPRING_DATASOURCE_PASSWORD=qa-auth-pass-2026 \
SPRING_DATASOURCE_DRIVERCLASSNAME=org.postgresql.Driver \
JWT_SECRET=qa-jwt-secret-0123456789abcdef0123456789abcdef \
PORT=8180 ./mvnw -q spring-boot:run -Dspring-boot.run.profiles=dev

# lesson-service (port 8182)
cd lesson-service
SPRING_DATASOURCE_URL="jdbc:postgresql://127.0.0.1:15433/lesson_qa" \
SPRING_DATASOURCE_USERNAME=cadventure \
SPRING_DATASOURCE_PASSWORD=qa-lesson-pass-2026 \
JWT_SECRET=qa-jwt-secret-0123456789abcdef0123456789abcdef \
ADMIN_SECRET=qa-admin-secret \
PORT=8182 ./mvnw -q spring-boot:run -Dspring-boot.run.profiles=dev
```

Startup takes ~60–90 s per service. JWT_SECRET must be **identical in both services** and ≥ 256 bits (jjwt rejects shorter keys).

Notes:
- The dev profile alone does NOT work for auth-service: H2 driver is `test`-scoped in `auth-service/pom.xml` → `Cannot load driver class: org.h2.Driver`. The env-var datasource overrides above mirror what `docker-compose.yml` does in practice.
- `docker compose up` cannot build lesson-service: its image file is named `dockerfile` (lowercase) and does `COPY target/*.jar` of a jar that is never built. Do not rely on the full compose stack; the frontend container would also be built from the same broken assumptions. Databases-only compose usage (`auth-db`, `lesson-db`) is fine.

## Lesson seed data

lesson_qa is seeded with 3 lessons (id 1–3):

1. "Hello, C#" — code prints `Hello, World!`
2. "Simple Math" — code prints `5`
3. "Text Output" — code prints `C-Adventure`

Seed script content (run with `docker exec -i lesson-db psql -U cadventure -d lesson_qa < seed.sql`):

```sql
TRUNCATE lesson RESTART IDENTITY CASCADE;
INSERT INTO lesson (id, title, description, initial_code, expected_output) VALUES
(1, 'Hello, C#', 'Print the greeting exactly as shown.', 'Console.WriteLine("Hello, World!");', 'Hello, World!'),
(2, 'Simple Math', 'Print the result of 2 + 3.', 'Console.WriteLine(2 + 3);', '5'),
(3, 'Text Output', 'Print the platform name.', 'Console.WriteLine("C-Adventure");', 'C-Adventure');
SELECT setval('lesson_id_seq', (SELECT MAX(id) FROM lesson));
```

## Frontend proxy — ACTION REQUIRED before UI testing

`frontend/vite.config.js` hardcodes the dev proxy to `/auth → localhost:8080` (occupied by Apache) and `/lessons`, `/progress → localhost:8082` (empty). A QA config override must be created and used; the frontend must run on 5174 (5173 is taken). **The tester creates this file** (test config, not product code):

Create `frontend/vite.config.qa.js`:

```js
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

export default defineConfig({
  plugins: [vue()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  server: {
    port: 5174,
    proxy: {
      '/auth': { target: 'http://localhost:8180', changeOrigin: true },
      '/lessons': { target: 'http://localhost:8182', changeOrigin: true },
      '/progress': { target: 'http://localhost:8182', changeOrigin: true },
    },
  },
})
```

Run from `frontend/`:

```bash
npm ci          # already installed by QA Manager
npx vite --config vite.config.qa.js --port 5174 --strictPort
```

Then the app is at http://localhost:5174 with working auth + lesson proxying.

## Known blockers

1. **Code execution is down (external)** — issue [#40](https://github.com/Herbertph/c-adventure/issues/40): the public Piston API is whitelist-only since 2026-02-15 and returns `401`. The URL is hardcoded in `CodeExecutionService.java` with no config override, so `POST /lessons/submit` always answers `{"success": false, "actual": "Error when executing code: 401 ..."}`. Test cases that require successful code execution (TC-F-10, TC-E-01, TC-A-17) run as **Blocked — external service**, with the failure-handling path still testable. Hosting our own Piston instance would not help without a product code change (hardcoded URL).
2. **Frontend crashes on Node 22** — issue [#39](https://github.com/Herbertph/c-adventure/issues/39): `tailwind.config.js` uses CommonJS while the package is `"type": "module"`; the dev server dies on the first page request and `npm run build` fails. Workaround below.
3. Dockerized full stack is unbuildable (lesson-service image) — local run instructions above are the working path.

## Frontend crash workaround (test config — created by the tester, not committed as product change)

Copy the Tailwind config to a CommonJS file and inline the PostCSS plugins in the QA vite config:

Create `frontend/tailwind.qa.config.cjs` — same content as `frontend/tailwind.config.js` (it is valid CommonJS; the `.cjs` extension makes Node load it correctly).

Create `frontend/vite.config.qa.js`:

```js
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import tailwindcss from 'tailwindcss'
import autoprefixer from 'autoprefixer'
import qaTailwind from './tailwind.qa.config.cjs'

export default defineConfig({
  plugins: [vue()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  css: {
    postcss: { plugins: [tailwindcss(qaTailwind), autoprefixer] },
  },
  server: {
    port: 5174,
    proxy: {
      '/auth': { target: 'http://localhost:8180', changeOrigin: true },
      '/lessons': { target: 'http://localhost:8182', changeOrigin: true },
      '/progress': { target: 'http://localhost:8182', changeOrigin: true },
    },
  },
})
```

Run from `frontend/`:

```bash
npx vite --config vite.config.qa.js --port 5174 --strictPort
```

This keeps styling at full fidelity and fixes both the crash and the proxy targets. The QA instance is then at http://localhost:5174.

## Smoke test evidence (2026-11-28, all green)

### Cycle 2 smoke (QA Manager, re-run, all green)

- `GET /auth/health` :8180 → 200; `GET /health` (lesson) :8182 → 200
- Frontend QA instance :5174 → 200; `/src/style.css` → 200 (Node-22 workaround works)
- Proxy through :5174: `/auth/health` → 200; `/lessons` → 3 seeded lessons
- `OPTIONS /auth/login` through :5174 with `Origin: http://localhost:5174` → 204 (Origin-strip workaround for #9 works)
- `POST /auth/register` (5-field contract) → 200 "User registered successfully"
- `docker-compose.override.yml` recreation was required this cycle: without published DB ports both backends crashed with `Connection refused` (see "Cycle 2 restart notes").

### Cycle 1 smoke (original)

- `GET /auth/health` → 200 "OK"; `GET /health` (lesson) → 200 "OK"
- `POST /auth/register` with `{email, password, confirmPassword, firstName, lastName}` → 200 "User registered successfully"
  - README documents only `{email, password, name}` — real contract requires all 5 fields (finding for API QA)
- `POST /auth/login` → 200 JWT (HS256, subject = email)
- `GET /auth/me` with token → 200 `{id, firstName, lastName, email}` (no password — good)
- `GET /lessons` anonymous → 200 with 3 seeded lessons
- `GET /lessons/1` anonymous → 200; `GET /lessons/2` anonymous → 403 (note: 403, not 401 as README implies)
- `POST /progress` with token → 200; `GET /progress` with token → 200 `[1]`
- `GET /lessons/2` after completing lesson 1 → 200 (sequential unlock works end-to-end)
- `POST /lessons/submit` → 200 `{"success": false, "actual": "Error when executing code: 401 ...Piston..."}` (blocked externally, controlled failure response)

## QA frontend instance (updated by Functional QA, 2026-11-28)

State: **running on http://localhost:5174** (Vite PID changes on restart — `netstat -ano | grep :5174`). Verified: `/` 200, `/src/style.css` 200, `/auth/health` 200, `/lessons` 200 through the proxy.

Cycle-2 re-run (Functional QA): the instance was found **down** (`:5174` not listening) while both backends were healthy; restarted with the command below, PID **26612**, and re-verified the four checks above. `#9` was also re-confirmed directly: `OPTIONS`/`POST /auth/register` with `Origin: http://localhost:5174` → 403, the same POST without `Origin` → 200. The Origin strip is still required.

Files (QA test config, local only — do not commit as product code, see `.git/info/exclude` notes below):
- `frontend/tailwind.qa.config.cjs` — copy of `tailwind.config.js`. **The upstream `require('tailwindcss/defaultTheme')` had to be inlined as a static font list**: Vite bundles the `.cjs` into an ESM temp module and the dynamic `require` fails with `Dynamic require of ".../tailwindcss/defaultTheme.js" is not supported`. That was the second failure after the one described in #39.
- `frontend/vite.config.qa.js` — the config from "Frontend crash workaround" **plus** an `Origin`/`Referer` strip in the dev proxy (see below).

Restart:
```bash
cd frontend
npx vite --config vite.config.qa.js --port 5174 --strictPort   # run in the background
```

**Cycle 2 state (Mobile & UI QA, 2026-11-28):** `:5174` was down at the start of the mobile run and came back up on its own while QA started it (listening PID 26612, log shows that instance was started elsewhere in the team). No restart was needed; check `curl -s -o /dev/null -w "%{http_code}" http://localhost:5174/` before investigating UI failures.

### Origin strip — QA-only workaround for the CORS defect (#9)

With the plain proxy the browser's `Origin: http://localhost:5174` is forwarded, and both services allow only `https://c-adventure.vercel.app`, so **every** auth/lesson/progress call from the UI returns `403 Invalid CORS request` (register and login are impossible). Verified: same `POST /auth/register` without an `Origin` header → 200.

The QA config therefore removes `Origin` and `Referer` in the proxy (`proxy.on('proxyReq', ...)` for `/auth`, `/lessons`, `/progress`). This is a test-environment workaround, not a product fix: it lets the functional/UI cases run while #9 is open. The defect itself is recorded as failed case TC-F-02 in `docs/test-reports/functional-qa-tc-f.md`.

### Test accounts created during the functional run

Emails of the form `qa.user<timestamp>@test.local`, password `Passw0rd!2026`, first name `Quality`, last name `Tester`; registered against `auth_qa`. Progress rows exist for these emails in `lesson_qa` (lesson 1 completed for most of them).

## Stopping the environment (when the cycle ends)

- Backends: stop the Java PIDs (auth PID 35212, lesson PID 10616 as of writing — re-check `netstat -ano | grep -E ":8180|:8182"`).
- Frontend QA instance: stop the Vite PID on 5174.
- Databases: `docker compose down` (keeps volumes). Do NOT use `-v` — pre-existing dev data lives in those volumes.
- Never stop: Apache on 8080, the pre-existing Node server on 5173, or Unflaky itself (port 4646).

## Automated suite (added by Automation QA, 2026-11-28)

Playwright suite in `tests/e2e/` (see `tests/e2e/README.md`). It reuses this environment and starts the SPA itself if :5174 is down:

```bash
cd tests/e2e && npx playwright test        # ui + api projects, retries 0
```

- Ran 2× consecutively: 27 tests, exit 0, 0 flaky (`docs/test-reports/automation-qa-e2e-suite.md`).
- While the suite ran, `frontend/vite.config.qa.js` was edited by another member; Vite restarted and stopped listening on 5174, which made every UI test fail with a navigation timeout. Restarting the same command fixed it — check `curl -s -o /dev/null -w "%{http_code}" http://localhost:5174/` before investigating UI failures.
- Seed check needs the `lesson-db` container (`docker exec lesson-db psql -U cadventure -d lesson_qa`); it applies the fixture inside a rolled-back transaction, so shared lesson/progress data is not modified.

### Cycle 2 re-run (Automation QA, 2026-11-28)

- The suite is now 28 tests (23 asserted passes + 5 expected failures for open issues, one of them the new #41 check).
- Started nothing: `:8180` and `:8182` were already up and `:5174` was served by another member's Vite instance (a duplicate start exits with `EADDRINUSE`); no service was restarted or stopped.
- `cd tests/e2e && npm ci && npx playwright test` → 28/28 expected, exit 0, ~1.4 min, twice consecutively; `--project=api` takes ~6 s.
- One intermediate run timed out on the `profile page shows lesson progress (#1)` check while the machine was loaded (2.0 min run); 6 re-runs passed. Check `:5174` and other running suites before blaming a test.
- Results: `docs/test-reports/automation-qa-e2e-cycle-2.md`.
