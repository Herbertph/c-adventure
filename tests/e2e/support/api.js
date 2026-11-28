import { createHmac } from 'node:crypto'
import { expect } from '@playwright/test'

export const AUTH_URL = process.env.QA_AUTH_URL || 'http://localhost:8180'
export const LESSON_URL = process.env.QA_LESSON_URL || 'http://localhost:8182'

// Secret used by both services in the local QA environment (docs/test-environment.md).
export const QA_JWT_SECRET = 'qa-jwt-secret-0123456789abcdef0123456789abcdef'
export const WRONG_JWT_SECRET = 'qa-wrong-secret-fedcba9876543210fedcba9876543210'

let sequence = 0

/**
 * Build a throwaway account. Every run gets new addresses so the suite never
 * touches accounts a human tester (or a real user) created.
 * The backend requires firstName/lastName with at least 3 letters.
 */
export function newUser(prefix = 'qa.e2e') {
  const stamp = Date.now()
  sequence += 1
  const unique = `${stamp}.${sequence}.${Math.random().toString(36).slice(2, 7)}`
  return {
    email: `${prefix}.${unique}@test.local`,
    password: 'Qa!Passw0rd2026',
    confirmPassword: 'Qa!Passw0rd2026',
    firstName: 'Automation',
    lastName: 'Tester',
  }
}

export async function register(request, user) {
  return request.post(`${AUTH_URL}/auth/register`, { data: user })
}

export async function login(request, user) {
  const res = await request.post(`${AUTH_URL}/auth/login`, {
    data: { email: user.email, password: user.password },
  })
  expect(res.status(), `login for ${user.email} should succeed`).toBe(200)
  const body = (await res.text()).trim()
  // The endpoint answers with the raw JWT string (optionally JSON-quoted).
  return body.replace(/^"|"$/g, '')
}

export async function registerAndLogin(request, user = newUser()) {
  const reg = await register(request, user)
  expect(reg.status(), `register for ${user.email}: ${await reg.text()}`).toBe(200)
  const token = await login(request, user)
  return { user, token }
}

export function authHeaders(token) {
  return { Authorization: `Bearer ${token}` }
}

function base64url(value) {
  return Buffer.from(value).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
}

/** Minimal HS256 JWT signer, used to prove the services check the signature. */
export function signJwt(payload, secret, { ttlSeconds = 3600 } = {}) {
  const now = Math.floor(Date.now() / 1000)
  const header = { alg: 'HS256', typ: 'JWT' }
  const claims = { iat: now, exp: now + ttlSeconds, ...payload }
  const unsigned = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(claims))}`
  const signature = createHmac('sha256', secret).update(unsigned).digest('base64')
    .replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
  return `${unsigned}.${signature}`
}

export async function completedLessonIds(request, token) {
  const res = await request.get(`${LESSON_URL}/progress`, { headers: authHeaders(token) })
  expect(res.status()).toBe(200)
  return (await res.json()).map(Number)
}
