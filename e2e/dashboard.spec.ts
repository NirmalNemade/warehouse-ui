import { expect, test } from '@playwright/test'
import { Api, uiLogin } from './helpers'

test('auditor dashboard shows live counts and seven days of history ending with the current state', async ({ page, request }) => {
  const api = await Api.login(request, 'auditor')
  const map = await api.map()

  await uiLogin(page, 'auditor')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Auditor dashboard' }).click()

  await expect(page.getByTestId('stat-occupied-value')).toHaveText(String(map.occupied))
  await expect(page.getByTestId('stat-free-value')).toHaveText(String(map.free))
  await expect(page.getByTestId('history-definition')).toContainText('end of each day')
  await expect(page.getByTestId('history-chart').locator('.recharts-bar-rectangle').first()).toBeVisible()

  const rows = page.getByTestId('history-table').locator('tbody tr')
  await expect(rows).toHaveCount(7)
  const today = rows.last()
  await expect(today.locator('td').first()).toContainText('(now)')
  await expect(today.locator('td').nth(1)).toHaveText(String(map.occupied))
  await expect(today.locator('td').nth(2)).toHaveText(String(map.free))
  // Every day accounts for all 24 storage locations.
  for (let i = 0; i < 7; i++) {
    const cells = rows.nth(i).locator('td')
    const occupied = Number(await cells.nth(1).innerText())
    const free = Number(await cells.nth(2).innerText())
    expect(occupied + free).toBe(24)
  }
})
