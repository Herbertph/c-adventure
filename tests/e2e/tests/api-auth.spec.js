import { test, expect } from '@playwright/test'
import { AUTH_URL, authHeaders, login, newUser, register } from '../support/api.js'

// TC-E-05: auth-service round trip (register -> login -> me).
test('TC-E-05 register, login and /auth/me round trip', async ({ request }) => {
  const user = newUser('qa.e2e.auth')

  const registered = await register(request, user)
  expect(registered.status()).toBe(200)
  expect((await registered.text()).trim()).toMatch(/registered/i)

  const token = await login(request, user)
  expect(token.split('.')).toHaveLength(3)

  const me = await request.get(`${AUTH_URL}/auth/me`, { headers: authHeaders(token) })
  expect(me.status()).toBe(200)
  const body = await me.json()

  expect(body.email).toBe(user.email)
  expect(body.firstName).toBe(user.firstName)
  expect(body.lastName).toBe(user.lastName)
  expect(body.id ?? body.userId, 'user id is exposed for the client').toBeTruthy()
  expect(JSON.stringify(body).toLowerCase()).not.toContain('password')
})

test('TC-E-05b /auth/me rejects missing and garbage tokens', async ({ request }) => {
  const anonymous = await request.get(`${AUTH_URL}/auth/me`)
  expect([401, 403]).toContain(anonymous.status())

  const garbage = await request.get(`${AUTH_URL}/auth/me`, {
    headers: { Authorization: 'Bearer not-a-real-token' },
  })
  expect([401, 403]).toContain(garbage.status())
})

test('TC-E-05c registering the same email twice is rejected with a client error', async ({ request }) => {
  const user = newUser('qa.e2e.dupapi')
  expect((await register(request, user)).status()).toBe(200)

  const duplicate = await register(request, user)
  expect(duplicate.status(), 'duplicate email must not be a 500').toBeGreaterThanOrEqual(400)
  expect(duplicate.status()).toBeLessThan(500)
})
