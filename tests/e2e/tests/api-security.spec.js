import { test, expect } from '@playwright/test'
import {
  authHeaders,
  LESSON_URL,
  login,
  newUser,
  register,
  registerAndLogin,
  signJwt,
  WRONG_JWT_SECRET,
} from '../support/api.js'

const REJECTED = [401, 403]

// TC-E-06: lesson and progress endpoints must reject anonymous and forged callers.
test('TC-E-06 progress endpoints reject requests without a token', async ({ request }) => {
  const get = await request.get(`${LESSON_URL}/progress`)
  expect(REJECTED, `GET /progress anonymous returned ${get.status()} (issue #16 expects 401)`).toContain(get.status())

  const post = await request.post(`${LESSON_URL}/progress`, { data: { lessonId: 1 } })
  expect(REJECTED, `POST /progress anonymous returned ${post.status()} (issue #16 expects 401)`).toContain(post.status())
})

test('TC-E-06b a token signed with a foreign secret is rejected', async ({ request }) => {
  const user = newUser('qa.e2e.forged')
  const forged = signJwt({ sub: user.email }, WRONG_JWT_SECRET)

  const progress = await request.get(`${LESSON_URL}/progress`, { headers: authHeaders(forged) })
  expect(REJECTED).toContain(progress.status())

  // Lesson 2 is gated, so the signature must be verified there.
  const lesson = await request.get(`${LESSON_URL}/lessons/2`, { headers: authHeaders(forged) })
  expect(REJECTED).toContain(lesson.status())

  const write = await request.post(`${LESSON_URL}/progress`, {
    headers: authHeaders(forged),
    data: { lessonId: 1 },
  })
  expect(REJECTED).toContain(write.status())
})

test('TC-E-06c cross-service token is accepted but the unlock gate still applies', async ({ request }) => {
  const user = newUser('qa.e2e.crosssvc')
  expect((await register(request, user)).status()).toBe(200)
  const token = await login(request, user)

  // Same email, signed by auth-service: accepted by lesson-service ...
  const own = await request.get(`${LESSON_URL}/progress`, { headers: authHeaders(token) })
  expect(own.status()).toBe(200)

  // ... but lesson 2 stays locked until lesson 1 is completed.
  const gated = await request.get(`${LESSON_URL}/lessons/2`, { headers: authHeaders(token) })
  expect(gated.status()).toBe(403)

  // Lesson 1 is the free sample and stays readable.
  const open = await request.get(`${LESSON_URL}/lessons/1`)
  expect(open.status()).toBe(200)
})

test('TC-E-06d one user cannot read another user\'s progress', async ({ request }) => {
  const a = await registerAndLogin(request, newUser('qa.e2e.iso.a'))
  const b = await registerAndLogin(request, newUser('qa.e2e.iso.b'))

  const write = await request.post(`${LESSON_URL}/progress`, {
    headers: authHeaders(a.token),
    data: { lessonId: 1 },
  })
  expect(write.status()).toBe(200)

  const bProgress = await request.get(`${LESSON_URL}/progress`, { headers: authHeaders(b.token) })
  expect(bProgress.status()).toBe(200)
  expect(await bProgress.json()).toEqual([])
})
