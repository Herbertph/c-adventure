import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')

// TC-E-10: README setup commands work as written or the gap is documented.
test('TC-E-10 docker compose configuration is valid and the documented build gap is still accurate', () => {
  const composeCheck = execFileSync('docker', ['compose', 'config', '--quiet'], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 60_000,
  })
  expect(composeCheck.trim()).toBe('')

  const readme = readFileSync(resolve(repoRoot, 'README.md'), 'utf8')
  expect(readme).toMatch(/docker[- ]compose/i)

  // docs/test-environment.md records that the full stack cannot be built:
  // lesson-service ships a lowercase "dockerfile" and no Dockerfile at all.
  // readdirSync is used because the file system may be case-insensitive.
  const serviceFiles = readdirSync(resolve(repoRoot, 'lesson-service'))
  expect(serviceFiles.includes('dockerfile'), 'documented gap #31: lesson-service/dockerfile (lowercase) exists').toBe(true)
  expect(serviceFiles.includes('Dockerfile'), 'documented gap #31: no Dockerfile, so docker compose build cannot work').toBe(false)

  // The local path documented instead of Docker must be available.
  expect(existsSync(resolve(repoRoot, 'auth-service/mvnw'))).toBe(true)
  expect(existsSync(resolve(repoRoot, 'lesson-service/mvnw'))).toBe(true)
})
