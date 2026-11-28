import { test, expect } from '@playwright/test'
import { authHeaders, LESSON_URL, newUser, registerAndLogin } from '../support/api.js'
import { lessonCard, loginThroughUi, openLessons, registerThroughUi, storedToken } from '../support/ui.js'

test('home page renders with the course overview and no console errors', async ({ page }) => {
  const consoleErrors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  await page.goto('/')

  await expect(page.getByRole('heading', { name: /Unlock your Inner Code/i })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Talk to us' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /How it works|How It Works/i })).toBeVisible()

  // Navigation from the header must move the app, not reload a blank page.
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await expect(page.getByRole('heading', { name: /Unlock your Inner Code/i })).toBeVisible()
  expect(consoleErrors).toEqual([])
})

test('registering an already-used email shows a readable error and keeps the user on the form', async ({ page, request }) => {
  const user = newUser('qa.e2e.dup')
  const first = await request.post('http://localhost:8180/auth/register', { data: user })
  expect(first.status()).toBe(200)
  await first.text()

  await page.goto('/#/register')
  const texts = page.locator('form input[type="text"]')
  await texts.nth(0).fill(user.firstName)
  await texts.nth(1).fill(user.lastName)
  await page.locator('form input[type="email"]').fill(user.email)
  const passwords = page.locator('form input[type="password"]')
  await passwords.nth(0).fill(user.password)
  await passwords.nth(1).fill(user.confirmPassword)
  await page.getByRole('button', { name: 'Register', exact: true }).click()

  const error = page.locator('form .text-red-500')
  await expect(error).toBeVisible()
  await expect(error).not.toHaveText(/^\s*$/)
  await expect(page).toHaveURL(/#\/register$/)
})

test('session survives a page refresh and protected pages stay usable', async ({ page, request }) => {
  const user = newUser('qa.e2e.refresh')
  const reg = await request.post('http://localhost:8180/auth/register', { data: user })
  expect(reg.status()).toBe(200)
  await reg.text()

  await loginThroughUi(page, user)
  const token = await storedToken(page)
  expect(token).toBeTruthy()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Seus dados' })).toBeVisible()
  await openLessons(page)
  expect(await storedToken(page)).toBe(token)
})

test('lesson cards distinguish completed, ready and locked lessons', async ({ page, request }) => {
  const { user, token } = await registerAndLogin(request, newUser('qa.e2e.cards'))
  await request.post(`${LESSON_URL}/progress`, { headers: authHeaders(token), data: { lessonId: 1 } })

  await loginThroughUi(page, user)
  await openLessons(page)

  await expect(lessonCard(page, 'Lesson 1')).toContainText('Completed')
  await expect(lessonCard(page, 'Lesson 2')).toContainText('Ready')
  await expect(lessonCard(page, 'Lesson 3')).toContainText('Locked')
})

test('wrong code shows the failure state with expected and actual output', async ({ page, request }) => {
  const { user } = await registerAndLogin(request, newUser('qa.e2e.wrongcode'))
  await loginThroughUi(page, user)
  await openLessons(page)
  await lessonCard(page, 'Lesson 1').click()
  await expect(page.getByRole('heading', { name: 'Hello, C#' })).toBeVisible()

  await page.route('**/lessons/submit', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: false, expected: 'Hello, World!', actual: 'Hello, C#!' }),
    }),
  )
  await page.getByRole('button', { name: 'RUN', exact: true }).click()

  await expect(page.getByText('Código incorreto.')).toBeVisible()
  await expect(page.getByText(/Expected:\s*Hello, World!/)).toBeVisible()
  await expect(page.getByText(/Actual:\s*Hello, C#!/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ir para a próxima lição' })).toHaveCount(0)
})

test('logout clears the session and a protected page redirects to login', async ({ page, request }) => {
  const user = newUser('qa.e2e.logout')
  const reg = await request.post('http://localhost:8180/auth/register', { data: user })
  expect(reg.status()).toBe(200)
  await reg.text()
  await loginThroughUi(page, user)

  await page.getByRole('banner').getByRole('button', { name: 'Logout' }).click()
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull()

  await page.goto('/#/me')
  await expect(page).toHaveURL(/#\/login$/)
  await expect(page.getByRole('heading', { name: 'Bem-vindo de volta!' })).toBeVisible()
})

test('bug report widget opens and reports success when the external endpoint accepts', async ({ page }) => {
  // Formspree is external; stub it so the check does not send real reports.
  await page.route('https://formspree.io/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }),
  )
  await page.goto('/')

  const opener = page.getByRole('button', { name: 'Report a bug' })
  await expect(opener).toBeVisible()
  await opener.click()
  await expect(page.getByRole('heading', { name: 'Report a bug' })).toBeVisible()

  await page.getByPlaceholder('Describe the issue...').fill('Automated QA probe')
  await page.getByRole('button', { name: 'Send', exact: true }).click()
  await expect(page.getByText('Thank you! Your report was sent.')).toBeVisible()
})
