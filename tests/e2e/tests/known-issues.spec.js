import { test, expect } from '@playwright/test'
import { AUTH_URL, LESSON_URL, newUser, register, registerAndLogin } from '../support/api.js'
import { lessonCard, loginThroughUi, openLessons, storedToken } from '../support/ui.js'

/**
 * Known defects, kept as executable regression checks.
 *
 * `test.fail()` marks the case as an expected failure: the suite stays green
 * while the defect is open, and it turns red (unexpected pass) as soon as the
 * client fixes it, which is the signal to remove the marker. Remove the
 * `test.fail()` line when the referenced issue is closed.
 */

test('free lesson 1 is reachable for anonymous visitors (#44)', async ({ page }) => {
  test.fail()
  await page.goto('/#/lessons/1')
  await expect(page.getByRole('heading', { name: 'Hello, C#' })).toBeVisible()
})

test('lesson list is data-driven: card title comes from GET /lessons (#2)', async ({ page, request }) => {
  test.fail()
  const user = newUser('qa.e2e.cardsdata')
  const registered = await request.post('http://localhost:8180/auth/register', { data: user })
  expect(registered.status()).toBe(200)
  await registered.text()

  const requested = []
  page.on('request', (req) => {
    if (req.url().includes('/lessons') && req.method() === 'GET') requested.push(req.url())
  })

  await loginThroughUi(page, user)
  await openLessons(page)

  // The service names lesson 1 "Hello, C#"; the UI must not invent its own list.
  await expect(lessonCard(page, 'Hello, C#')).toBeVisible()
  expect(requested.some((url) => url.endsWith('/lessons')), 'the list page must call GET /lessons').toBe(true)
})

test('profile page shows lesson progress (#1)', async ({ page, request }) => {
  test.fail()
  const { user, token } = await registerAndLogin(request, newUser('qa.e2e.progress'))

  const progress = await request.post(`${LESSON_URL}/progress`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { lessonId: 1 },
  })
  expect(progress.status()).toBe(200)

  await loginThroughUi(page, user)
  await page.goto('/#/me')
  await expect(page.getByRole('heading', { name: 'Seus dados' })).toBeVisible()

  const profile = page.locator('section').first()
  await expect(profile).toContainText(/progress|complet/i)
  await expect(profile).toContainText(/Hello, C#|1 of 3|1\/3/)
  expect(await storedToken(page)).toBeTruthy()
})

test('login failures answer 401 Unauthorized, not 400 Bad Request (#41)', async ({ request }) => {
  test.fail()
  const user = newUser('qa.e2e.loginstatus')
  const registered = await register(request, user)
  expect(registered.status()).toBe(200)
  await registered.text()

  const wrongPassword = await request.post(`${AUTH_URL}/auth/login`, {
    data: { email: user.email, password: 'Wrong!Passw0rd2026' },
  })
  expect(wrongPassword.status(), 'wrong password must be 401').toBe(401)

  const unknownEmail = await request.post(`${AUTH_URL}/auth/login`, {
    data: { email: `qa.e2e.unknown.${Date.now()}@test.local`, password: 'Qa!Passw0rd2026' },
  })
  expect(unknownEmail.status(), 'unknown email must be 401').toBe(401)
})

test('lesson view shows an error state when the lesson cannot be loaded (#4)', async ({ page, request }) => {
  test.fail()
  const user = newUser('qa.e2e.loaderror')
  const registered = await request.post('http://localhost:8180/auth/register', { data: user })
  expect(registered.status()).toBe(200)
  await registered.text()
  await loginThroughUi(page, user)

  await page.route('**/lessons/1', (route) =>
    route.fulfill({ status: 500, contentType: 'text/plain', body: 'boom' }),
  )
  await page.goto('/#/lessons/1')

  await expect(page.getByText('Carregando lição...')).toBeHidden({ timeout: 8_000 })
  await expect(page.getByText(/erro|error|failed|não foi possível/i).first()).toBeVisible({ timeout: 8_000 })
})
