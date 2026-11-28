import { test, expect } from '@playwright/test'
import { authHeaders, LESSON_URL, newUser, registerAndLogin } from '../support/api.js'

// Live behaviour of POST /lessons/submit. The external Piston API is
// whitelist-only (issue #40), so a successful run cannot happen in this
// environment; what we can and must verify is the controlled failure (R2.8).
test('submit with correct code fails in a controlled way while code execution is blocked (#40)', async ({ request }) => {
  const { user, token } = await registerAndLogin(request, newUser('qa.e2e.submit'))

  const res = await request.post(`${LESSON_URL}/lessons/submit`, {
    headers: authHeaders(token),
    data: {
      lessonId: 1,
      language: 'csharp',
      code: 'Console.WriteLine("Hello, World!");',
      input: '',
    },
  })

  expect(res.status(), 'a blocked external dependency must not produce a 5xx').toBe(200)
  const body = await res.json()
  expect(body.success).toBe(false)
  expect(body.expected).toBe('Hello, World!')
  expect(String(body.actual)).toMatch(/Error when executing code|401/i)

  // No progress may be recorded for a failed submission.
  const progress = await request.get(`${LESSON_URL}/progress`, { headers: authHeaders(token) })
  expect(await progress.json()).toEqual([])
  expect(user.email).toMatch(/@test\.local$/)
})
