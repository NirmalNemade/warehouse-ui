import { expect, test } from '@playwright/test'
import { Api, uiLogin } from './helpers'

test('auditor can inspect an occupied location but has no unload control', async ({ page, request }) => {
  const api = await Api.login(request, 'auditor')
  const occupied = (await api.map()).locations.find((l) => l.state === 'OCCUPIED')
  test.skip(!occupied, 'needs at least one occupied location (seed data provides several)')

  await uiLogin(page, 'auditor')
  await page.getByTestId(`cell-${occupied!.code}`).click()
  await expect(page.getByTestId('panel-pallet-number')).toHaveText(occupied!.pallet!.pallet_number)
  await expect(page.getByRole('button', { name: 'Unload pallet' })).toHaveCount(0)
})

test('the API itself refuses stock operations and user admin for an auditor', async ({ request }) => {
  const api = await Api.login(request, 'auditor')
  const [free] = (await api.map()).locations.filter((l) => l.state === 'FREE').map((l) => l.code)
  const load = await api.post('/api/operations/load/', {
    pallet_number: 'AUDITOR-TRY', barcode: 'AUDITOR-TRY', product_name: 'x', quantity: 1, location: free,
  })
  expect(load.status()).toBe(403)
  expect((await api.map()).locations.find((l) => l.code === free)?.state).toBe('FREE')
  expect((await api.get('/api/users/')).status()).toBe(403)
})

test('technician opening the users or dashboard address directly sees an access message', async ({ page }) => {
  await uiLogin(page, 'technician')
  await page.goto('/users')
  await expect(page.getByTestId('no-access')).toContainText('user administration')
  await page.goto('/dashboard')
  await expect(page.getByTestId('no-access')).toContainText('auditor dashboard')
})

test('every role can view the shuttle status', async ({ browser }) => {
  for (const role of ['admin', 'auditor', 'technician'] as const) {
    const page = await browser.newPage()
    await uiLogin(page, role)
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Shuttle' }).click()
    await expect(page.getByTestId('shuttle-id')).toHaveText('SHUTTLE-01')
    await expect(page.getByTestId('shuttle-battery')).toHaveText(/^\d{1,3}%$/)
    await page.close()
  }
})
