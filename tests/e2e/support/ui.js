import { expect } from '@playwright/test'

/**
 * The SPA uses hash history with base '/c-adventure/', so routes are reached as
 * '#/route'. Registration fields have no label association (issue #24), so the
 * fields are selected by type and order.
 */
export async function openRoute(page, route) {
  await page.goto(`/#/${route.replace(/^\//, '')}`)
  await expect(page.locator('#app')).toBeVisible()
}

export async function registerThroughUi(page, user) {
  await openRoute(page, 'register')
  const texts = page.locator('form input[type="text"]')
  await texts.nth(0).fill(user.firstName)
  await texts.nth(1).fill(user.lastName)
  await page.locator('form input[type="email"]').fill(user.email)
  const passwords = page.locator('form input[type="password"]')
  await passwords.nth(0).fill(user.password)
  await passwords.nth(1).fill(user.confirmPassword)
  await page.getByRole('button', { name: 'Register', exact: true }).click()
  await expect(page.getByText('Registration successful! Redirecting...')).toBeVisible()
  await page.waitForURL(/#\/login$/)
}

export async function loginThroughUi(page, user) {
  await openRoute(page, 'login')
  await page.locator('form input[type="email"]').fill(user.email)
  await page.locator('form input[type="password"]').fill(user.password)
  await page.getByRole('button', { name: 'Login', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Seus dados' })).toBeVisible()
}

export async function openLessons(page) {
  await page.getByRole('button', { name: 'Acessar lições' }).click()
  await expect(page.getByRole('heading', { name: 'Your Lessons' })).toBeVisible()
}

export function lessonCard(page, title) {
  return page.locator('div.cursor-pointer', { hasText: title }).first()
}

export async function storedToken(page) {
  return page.evaluate(() => localStorage.getItem('token'))
}

/** Fail-fast check: the app must not throw uncaught errors during a flow. */
export function collectPageErrors(page) {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}
