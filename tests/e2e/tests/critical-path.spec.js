import { test, expect } from '@playwright/test'
import { authHeaders, completedLessonIds, LESSON_URL, newUser, registerAndLogin } from '../support/api.js'
import {
  collectPageErrors,
  lessonCard,
  loginThroughUi,
  openLessons,
  registerThroughUi,
  storedToken,
} from '../support/ui.js'

// TC-E-01: register -> login -> lesson 1 -> submit -> progress.
// Code execution itself is blocked externally (issue #40, Piston 401), so the
// submit response is stubbed here to exercise the frontend contract. The live,
// unstubbed behaviour is asserted in api-submit.spec.js.
test('TC-E-01 register, login, open lesson 1, submit, progress is stored', async ({ page, request }) => {
  const user = newUser('qa.e2e.path')
  const pageErrors = collectPageErrors(page)

  await registerThroughUi(page, user)
  await loginThroughUi(page, user)
  await openLessons(page)

  await lessonCard(page, 'Lesson 1').click()
  await expect(page.getByRole('heading', { name: 'Hello, C#' })).toBeVisible()
  const editor = page.locator('textarea')
  await expect(editor).toHaveValue('Console.WriteLine("Hello, World!");')
  await expect(page.getByText('Saída esperada:')).toBeVisible()

  await page.route('**/lessons/submit', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, expected: 'Hello, World!', actual: 'Hello, World!' }),
    }),
  )

  await page.getByRole('button', { name: 'RUN', exact: true }).click()
  await expect(page.getByText('Código correto!')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ir para a próxima lição' })).toBeVisible()

  // The success path must persist progress through the real lesson-service.
  const token = await storedToken(page)
  expect(token, 'login must store a JWT').toBeTruthy()
  expect(await completedLessonIds(request, token)).toContain(1)

  expect(pageErrors, 'no uncaught frontend errors during the critical path').toEqual([])
})

test('TC-E-01b after a correct submission the next-lesson button opens lesson 2', async ({ page, request }) => {
  const user = newUser('qa.e2e.next')
  await registerThroughUi(page, user)
  await loginThroughUi(page, user)
  await openLessons(page)
  await lessonCard(page, 'Lesson 1').click()
  await expect(page.getByRole('heading', { name: 'Hello, C#' })).toBeVisible()

  await page.route('**/lessons/submit', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, expected: 'Hello, World!', actual: 'Hello, World!' }),
    }),
  )
  await page.getByRole('button', { name: 'RUN', exact: true }).click()
  await page.getByRole('button', { name: 'Ir para a próxima lição' }).click()

  await expect(page.getByRole('heading', { name: 'Simple Math' })).toBeVisible()
  await expect(page.locator('textarea')).toHaveValue('Console.WriteLine(2 + 3);')
})

// TC-E-02: completing lesson 1 (real progress API) unlocks lesson 2 in the UI.
test('TC-E-02 completing lesson 1 unlocks lesson 2 through the UI', async ({ page, request }) => {
  const { user, token } = await registerAndLogin(request, newUser('qa.e2e.unlock'))

  const progress = await request.post(`${LESSON_URL}/progress`, {
    headers: authHeaders(token),
    data: { lessonId: 1 },
  })
  expect(progress.status()).toBe(200)

  await loginThroughUi(page, user)
  await openLessons(page)

  await expect(lessonCard(page, 'Lesson 1')).toContainText('Completed')
  await expect(lessonCard(page, 'Lesson 2')).toContainText('Ready')
  await expect(lessonCard(page, 'Lesson 3')).toContainText('Locked')

  await lessonCard(page, 'Lesson 2').click()
  await expect(page.getByRole('heading', { name: 'Simple Math' })).toBeVisible()
})

// TC-E-04: anonymous visitor must not reach lesson 2 (no token -> login redirect).
test('TC-E-04 anonymous deep link to lesson 2 is denied in the UI', async ({ page }) => {
  await page.goto('/#/lessons/2')
  await expect(page.getByRole('heading', { name: 'Bem-vindo de volta!' })).toBeVisible()
  await expect(page).toHaveURL(/#\/login$/)
  await expect(page.getByText('Simple Math')).toHaveCount(0)
})

// TC-E-03: wrong credentials surface an error and store no token.
test('TC-E-03 wrong password shows an error and stores no token', async ({ page, request }) => {
  const { user } = await registerAndLogin(request, newUser('qa.e2e.badpass'))

  await page.goto('/#/login')
  await page.locator('form input[type="email"]').fill(user.email)
  await page.locator('form input[type="password"]').fill('definitely-not-the-password')
  await page.getByRole('button', { name: 'Login', exact: true }).click()

  await expect(page.locator('form').getByText(/invalid|credentials|password/i)).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull()
  await expect(page).toHaveURL(/#\/login$/)
})
