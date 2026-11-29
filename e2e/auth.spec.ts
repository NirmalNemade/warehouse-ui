import { expect, test } from '@playwright/test'
import { credentials, uiLogin } from './helpers'

test('wrong password shows an error and keeps the user signed out', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Username').fill(credentials('technician').username)
  await page.getByLabel('Password').fill('definitely-not-the-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByTestId('login-error')).toHaveText('Invalid username or password.')
  await expect(page.getByTestId('current-user')).toHaveCount(0)
})

test.describe('navigation follows the role', () => {
  const nav = (page: import('@playwright/test').Page) => page.getByRole('navigation', { name: 'Main' })

  test('technician: map, shuttle and Load; no dashboard or users', async ({ page }) => {
    await uiLogin(page, 'technician')
    await expect(page.getByRole('button', { name: 'Load', exact: true })).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Shuttle' })).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Auditor dashboard' })).toHaveCount(0)
    await expect(nav(page).getByRole('link', { name: 'Users' })).toHaveCount(0)
  })

  test('auditor: dashboard, but no Load and no users', async ({ page }) => {
    await uiLogin(page, 'auditor')
    await expect(nav(page).getByRole('link', { name: 'Auditor dashboard' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Load', exact: true })).toHaveCount(0)
    await expect(nav(page).getByRole('link', { name: 'Users' })).toHaveCount(0)
  })

  test('admin: every section and Load', async ({ page }) => {
    await uiLogin(page, 'admin')
    for (const name of ['Warehouse map', 'Shuttle', 'Auditor dashboard', 'Users']) {
      await expect(nav(page).getByRole('link', { name })).toBeVisible()
    }
    await expect(page.getByRole('button', { name: 'Load', exact: true })).toBeVisible()
  })
})

test('sign out returns to the login screen and the session stays closed after reload', async ({ page }) => {
  await uiLogin(page, 'auditor')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
})
