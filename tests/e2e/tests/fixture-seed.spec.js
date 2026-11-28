import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LESSON_URL } from '../support/api.js'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const fixturePath = resolve(here, '../fixtures/seed-lessons.sql')

const FIXTURE = [
  { id: 1, title: 'Hello, C#', expectedOutput: 'Hello, World!' },
  { id: 2, title: 'Simple Math', expectedOutput: '5' },
  { id: 3, title: 'Text Output', expectedOutput: 'C-Adventure' },
]

function psql(sql, { timeout = 30_000 } = {}) {
  return execFileSync(
    'docker',
    ['exec', '-i', 'lesson-db', 'psql', '-U', 'cadventure', '-d', 'lesson_qa', '-v', 'ON_ERROR_STOP=1', '-t', '-A', '-f', '-'],
    { input: sql, encoding: 'utf8', timeout },
  )
}

// TC-E-07: the seed fixture must produce the lessons the app expects.
test('TC-E-07 seed fixture applies to a clean lesson table and matches the live service', async ({ request }) => {
  const sql = readFileSync(fixturePath, 'utf8')
  for (const lesson of FIXTURE) {
    expect(sql).toContain(`(${lesson.id}, '${lesson.title}'`)
  }

  // 1) The script must apply cleanly against the real schema, from a clean table.
  //    It runs inside a transaction that is always rolled back, so shared data
  //    (and the progress rows of other testers) stays untouched.
  let output
  try {
    output = psql(`BEGIN;\nSET LOCAL statement_timeout = '15s';\n${sql}\nSELECT 'seeded=' || count(*) FROM lesson;\nROLLBACK;\n`)
  } catch (error) {
    throw new Error(
      `seed fixture could not be applied to lesson_qa (docker/psql required, see docs/test-environment.md): ${error.message}`,
    )
  }
  expect(output).toContain('seeded=3')

  // 2) The service must expose exactly those lessons.
  const res = await request.get(`${LESSON_URL}/lessons`)
  expect(res.status()).toBe(200)
  const lessons = await res.json()
  expect(lessons).toHaveLength(FIXTURE.length)

  for (const expected of FIXTURE) {
    const actual = lessons.find((lesson) => Number(lesson.id) === expected.id)
    expect(actual, `lesson ${expected.id} must exist`).toBeTruthy()
    expect(actual.title).toBe(expected.title)
    expect(actual.expectedOutput).toBe(expected.expectedOutput)
  }

  // 3) A rollback leaves the table as it was: the apply is repeatable.
  const counter = psql(`SELECT count(*) FROM lesson;\n`)
  expect(Number(counter.trim())).toBe(FIXTURE.length)
  expect(repoRoot.endsWith('c-adventure')).toBe(true)
})
