import { test, expect } from '@playwright/test'
import { authHeaders, LESSON_URL, newUser, registerAndLogin } from '../support/api.js'

// TC-E-09: the suite must only ever touch accounts it created itself.
test('TC-E-09 every run uses fresh @test.local accounts and never shares state', async ({ request }) => {
  const first = newUser('qa.e2e.unique')
  const second = newUser('qa.e2e.unique')

  for (const user of [first, second]) {
    expect(user.email).toMatch(/^qa\.e2e\.unique\.\d+\.\d+\.[a-z0-9]+@test\.local$/)
  }
  expect(first.email).not.toBe(second.email)

  const a = await registerAndLogin(request, first)
  const b = await registerAndLogin(request, second)

  const write = await request.post(`${LESSON_URL}/progress`, {
    headers: authHeaders(a.token),
    data: { lessonId: 1 },
  })
  expect(write.status()).toBe(200)

  const aProgress = await (await request.get(`${LESSON_URL}/progress`, { headers: authHeaders(a.token) })).json()
  const bProgress = await (await request.get(`${LESSON_URL}/progress`, { headers: authHeaders(b.token) })).json()

  expect(aProgress.map(Number)).toContain(1)
  expect(bProgress, 'a second account starts with empty progress').toEqual([])
})
