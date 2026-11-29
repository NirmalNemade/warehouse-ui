import { expect, test, type Page } from '@playwright/test'
import { Api, uiLogin, uniqueId } from './helpers'

// Pallets created by a test, unloaded afterwards so the suite can be rerun on the same database.
let created: { location: string; pallet: string }[] = []
test.afterEach(async ({ request }) => {
  if (!created.length) return
  const api = await Api.login(request, 'technician')
  for (const c of created) await api.unloadIfHolds(c.location, c.pallet)
  created = []
})

async function fillLoadDialog(page: Page, values: { pallet: string; barcode: string; product: string; quantity: string; location: string }) {
  await page.getByRole('button', { name: 'Load', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Load pallet' })
  await dialog.getByLabel('Pallet number').fill(values.pallet)
  await dialog.getByLabel('Barcode').fill(values.barcode)
  await dialog.getByLabel('Item / product name').fill(values.product)
  await dialog.getByLabel('Quantity').fill(values.quantity)
  await dialog.getByRole('combobox', { name: /Destination storage location/ }).click()
  await page.getByRole('option', { name: values.location, exact: true }).click()
  return dialog
}

test('technician loads a pallet into a free location, inspects it, then unloads it', async ({ page, request }) => {
  const api = await Api.login(request, 'technician')
  const [location] = await api.freeLocations()
  const pallet = uniqueId('P')
  const before = await api.map()

  await uiLogin(page, 'technician')
  const cell = page.getByTestId(`cell-${location}`)
  await expect(cell).toHaveAttribute('data-state', 'FREE')
  await expect(page.getByTestId(`cell-${location}-label`)).toHaveText('Free')

  const dialog = await fillLoadDialog(page, { pallet, barcode: uniqueId('BC'), product: 'Copy paper A4', quantity: '24', location })
  await dialog.getByRole('button', { name: 'Load pallet' }).click()
  created.push({ location, pallet })

  await expect(dialog).toBeHidden()
  await expect(page.getByTestId('toast')).toContainText(`Pallet ${pallet} was moved from A1 to ${location}.`)
  await expect(cell).toHaveAttribute('data-state', 'OCCUPIED')
  await expect(page.getByTestId(`cell-${location}-label`)).toHaveText('Occupied')
  await expect(page.getByTestId('count-occupied')).toHaveText(`Occupied: ${before.occupied + 1}`)

  // Details for the selected location come from the server.
  await expect(page.getByTestId('panel-pallet-number')).toHaveText(pallet)
  await expect(page.getByTestId('panel-product')).toHaveText('Copy paper A4')
  await expect(page.getByTestId('panel-quantity')).toHaveText('24')

  // Persisted, not just shown: the API agrees.
  const afterLoad = (await api.map()).locations.find((l) => l.code === location)
  expect(afterLoad?.pallet?.pallet_number).toBe(pallet)

  await page.getByRole('button', { name: 'Unload pallet' }).click()
  const confirm = page.getByRole('dialog', { name: `Unload ${pallet} from ${location}?` })
  await confirm.getByRole('button', { name: 'Unload' }).click()

  await expect(page.getByTestId('toast')).toContainText(`returned from ${location} to A1`)
  await expect(cell).toHaveAttribute('data-state', 'FREE')
  await expect(page.getByTestId('count-occupied')).toHaveText(`Occupied: ${before.occupied}`)
  expect((await api.map()).locations.find((l) => l.code === location)?.state).toBe('FREE')
})

test('invalid load input is rejected with field messages and nothing is stored', async ({ page, request }) => {
  const api = await Api.login(request, 'technician')
  const [location] = await api.freeLocations()
  const before = await api.map()

  await uiLogin(page, 'technician')
  const dialog = await fillLoadDialog(page, { pallet: 'bad pallet!', barcode: 'x', product: 'Widgets', quantity: '0', location })
  await dialog.getByRole('button', { name: 'Load pallet' }).click()

  await expect(dialog.getByText('Use 1–32 letters, digits or hyphens, starting with a letter or digit.')).toBeVisible()
  await expect(dialog.getByText('Use 4–64 letters, digits or hyphens.')).toBeVisible()
  await expect(dialog.getByText('Ensure this value is greater than or equal to 1.')).toBeVisible()
  await expect(dialog).toBeVisible()
  expect((await api.map()).occupied).toBe(before.occupied)
})

test('loading into a location another session just filled fails clearly and the map catches up', async ({ page, request }) => {
  const api = await Api.login(request, 'technician')
  const [location] = await api.freeLocations()

  await uiLogin(page, 'technician')
  const dialog = await fillLoadDialog(page, { pallet: uniqueId('P'), barcode: uniqueId('BC'), product: 'Rice 25kg bags', quantity: '10', location })

  // Another session takes the location while this dialog is open.
  const otherPallet = await api.load(location)
  created.push({ location, pallet: otherPallet })

  await dialog.getByRole('button', { name: 'Load pallet' }).click()
  await expect(dialog.getByTestId('load-error')).toHaveText(
    `${location} is already occupied by pallet ${otherPallet}. Choose a free location.`,
  )
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByTestId(`cell-${location}`)).toHaveAttribute('data-state', 'OCCUPIED')
})

test('changes made in another session appear on an open map within five seconds', async ({ page, request }) => {
  const api = await Api.login(request, 'technician')
  const [location] = await api.freeLocations()

  await uiLogin(page, 'auditor')
  const cell = page.getByTestId(`cell-${location}`)
  await expect(cell).toHaveAttribute('data-state', 'FREE')

  const pallet = await api.load(location)
  created.push({ location, pallet })
  await expect(cell).toHaveAttribute('data-state', 'OCCUPIED', { timeout: 5_000 })

  await api.unloadIfHolds(location, pallet)
  await expect(cell).toHaveAttribute('data-state', 'FREE', { timeout: 5_000 })
})
