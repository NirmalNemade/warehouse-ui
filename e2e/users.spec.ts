import { expect, test } from '@playwright/test'
import { API_BASE_URL, uiLogin, uniqueId } from './helpers'

test('admin creates a technician who can sign in, then removes their access', async ({ page, browser, request }) => {
  const username = uniqueId('e2e-user').toLowerCase()
  const password = `Pw-${uniqueId('x')}-long`

  await uiLogin(page, 'admin')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Users' }).click()
  await page.getByRole('button', { name: 'Create user' }).click()
  const dialog = page.getByRole('dialog', { name: 'Create user' })
  await dialog.getByLabel('Username').fill(username)
  await dialog.getByLabel('Password').fill(password)
  await dialog.getByRole('button', { name: 'Create user' }).click()
  await expect(page.getByTestId('toast')).toHaveText(`User ${username} was created as Technician.`)
  await expect(page.getByTestId(`user-status-${username}`)).toHaveText('Active')

  // The new account works in a separate browser session and has technician rights.
  const other = await browser.newPage()
  await other.goto('/')
  await other.getByLabel('Username').fill(username)
  await other.getByLabel('Password').fill(password)
  await other.getByRole('button', { name: 'Sign in' }).click()
  await expect(other.getByTestId('current-user')).toContainText(`${username} · Technician`)

  await page.getByTestId(`user-row-${username}`).getByRole('button', { name: 'Remove access' }).click()
  await page.getByRole('dialog', { name: `Remove access for ${username}?` }).getByRole('button', { name: 'Remove access' }).click()
  await expect(page.getByTestId(`user-status-${username}`)).toHaveText('Removed')

  // Their open session ends at the next poll, and they can no longer sign in.
  await expect(other.getByRole('button', { name: 'Sign in' })).toBeVisible({ timeout: 8_000 })
  const login = await request.post(`${API_BASE_URL}/api/auth/login/`, { data: { username, password } })
  expect(login.status()).toBe(401)
  await other.close()
})

test('admin sees a clear message for a weak password and the user is not created', async ({ page }) => {
  const username = uniqueId('weak').toLowerCase()
  await uiLogin(page, 'admin')
  await page.goto('/users')
  await page.getByRole('button', { name: 'Create user' }).click()
  const dialog = page.getByRole('dialog', { name: 'Create user' })
  await dialog.getByLabel('Username').fill(username)
  await dialog.getByLabel('Password').fill('short')
  await dialog.getByRole('button', { name: 'Create user' }).click()
  await expect(dialog.getByText(/too short/)).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByTestId(`user-row-${username}`)).toHaveCount(0)
})
