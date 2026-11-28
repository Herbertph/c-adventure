import { defineConfig } from '@playwright/test'

const UI_URL = process.env.QA_UI_URL || 'http://localhost:5174'
const AUTH_URL = process.env.QA_AUTH_URL || 'http://localhost:8180'
const LESSON_URL = process.env.QA_LESSON_URL || 'http://localhost:8182'

// QA config only. The product vite.config.js points the proxy at :8080/:8082
// (ports not used by this environment); see docs/test-environment.md.
export default defineConfig({
  testDir: './tests',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  // Shared backends: one worker keeps runs deterministic.
  workers: 1,
  // Retries hide flakiness; the suite must be stable on the first attempt.
  retries: 0,
  reporter: [
    ['list'],
    ['json', { outputFile: 'test-results/results.json' }],
    ['html', { outputFile: 'test-results/html/index.html', open: 'never' }],
  ],
  use: {
    baseURL: UI_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    {
      name: 'ui',
      testMatch: /(critical-path|ui-flows|known-issues)\.spec\.js/,
      use: { browserName: 'chromium' },
    },
    {
      name: 'api',
      testMatch: /(api-|fixture-seed|readme-commands|isolation).*\.spec\.js/,
    },
  ],
  webServer: {
    command: 'npm exec vite -- --config vite.config.qa.js --port 5174 --strictPort',
    cwd: '../../frontend',
    url: UI_URL,
    reuseExistingServer: true,
    timeout: 180_000,
    env: { QA_AUTH_URL: AUTH_URL, QA_LESSON_URL: LESSON_URL },
  },
})
