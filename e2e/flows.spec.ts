/**
 * Signed-in end-to-end flows against a LOCAL Supabase stack started in CI
 * (`supabase start` applies all migrations + supabase/seed.sql). Never runs
 * against production: enabled only when E2E_FLOWS=1 and Supabase is local.
 *
 * Covers the whole money flow: buyer COD checkout → creator ships → delivers →
 * buyer reviews and gets a receipt → admin collects the COD commission and the
 * action appears in the audit log.
 */
import { expect, test, type Page } from '@playwright/test'
import { freshTotp } from './totp'

// While a page streams in, React briefly keeps a hidden copy of the content, so
// locators target visible elements (:visible, role queries) and text uses .first().

const LOCAL = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '')
test.skip(!process.env.E2E_FLOWS || !LOCAL, 'Needs E2E_FLOWS=1 and a local Supabase (see CI job "e2e-flows")')
// Each step builds on the previous one's data, so a retry would start from a dirty state.
test.describe.configure({ mode: 'serial', retries: 0 })

const PASSWORD = 'krafft-dev-only' // seed.sql — local stack only
const PRODUCT = 'Kantha cushion cover, rust' // ৳950 by Nakshi Ghor (riya)

async function signIn(page: Page, email: string, next = '/', expectUrl?: RegExp) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`)
  await page.locator('input[name="email"]:visible').fill(email)
  await page.locator('input[name="password"]:visible').fill(PASSWORD)
  const target = expectUrl ?? new RegExp(`${next === '/' ? '/$' : next.replace(/\//g, '\\/')}`)
  await expect(async () => {
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page).toHaveURL(target, { timeout: 3000 })
  }).toPass({ timeout: 30_000 })
}

let adminSecret = ''

let orderUrl = ''

test('buyer places a cash-on-delivery order', async ({ page }) => {
  await signIn(page, 'buyer@krafft.test')
  await page.goto('/products?q=cushion')
  await page.getByRole('link', { name: PRODUCT }).first().click()
  await expect(page.getByRole('heading', { level: 1, name: PRODUCT })).toBeVisible()
  await page.getByRole('button', { name: 'Buy now' }).click()

  await expect(page).toHaveURL(/\/checkout$/)
  await page.locator('textarea[name="address"]:visible').fill('House 12, Road 5, Dhanmondi')
  await page.locator('input[name="city"]:visible').fill('Dhaka')
  await page.getByText('Cash on delivery', { exact: true }).first().click()
  await page.getByRole('button', { name: 'Place order' }).click()

  await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}\?placed=1/, { timeout: 20_000 })
  await expect(page.getByText('your order is confirmed').first()).toBeVisible()
  await expect(page.getByText('৳1,020').first()).toBeVisible() // ৳950 + ৳70 inside Dhaka
  orderUrl = page.url().split('?')[0]!
})

test('creator ships and delivers it', async ({ page }) => {
  await signIn(page, 'riya@krafft.test', '/creator/orders')
  const card = page.locator('li:visible', { hasText: PRODUCT }).first()
  await expect(card.getByText(/Courier collects/)).toBeVisible()
  await card.getByLabel('Courier').selectOption('Pathao')
  await card.getByLabel('Tracking number').fill('PTH-123456')
  await card.getByRole('button', { name: 'Mark shipped' }).click()
  await expect(page.getByText('Marked as shipped.').first()).toBeVisible()

  await page.goto('/creator/orders?tab=shipped')
  const shipped = page.locator('li:visible', { hasText: PRODUCT }).first()
  await shipped.getByRole('button', { name: 'Mark delivered' }).click()
  await expect(page.getByText('Marked as delivered.').first()).toBeVisible()

  await page.goto('/creator/earnings')
  await expect(page.getByText('You owe Krafft ৳114').first()).toBeVisible() // 12% of ৳950
})

test('buyer sees delivery, reviews and prints a receipt', async ({ page }) => {
  expect(orderUrl).not.toBe('')
  await signIn(page, 'buyer@krafft.test')
  await page.goto(orderUrl)
  await expect(page.getByText('PTH-123456').first()).toBeVisible()
  await page.getByRole('button', { name: '5 stars' }).click()
  await page.getByRole('textbox', { name: 'Review' }).fill('Beautiful stitching, arrived quickly.')
  await page.getByRole('button', { name: 'Post review' }).click()
  await expect(page.getByText('Thanks for your review!').first()).toBeVisible()

  await page.goto(`${orderUrl}/receipt`)
  await expect(page.getByText('Receipt', { exact: true }).first()).toBeVisible()
  await expect(page.getByText('Total (BDT)').first()).toBeVisible()
})

test('admin must set up two-factor sign-in before using the admin area', async ({ page }) => {
  await signIn(page, 'admin@krafft.test', '/admin/payouts', /\/mfa\/setup\?next=%2Fadmin%2Fpayouts/)
  await expect(page.getByRole('heading', { level: 1, name: 'Set up two-factor sign-in' })).toBeVisible()
  adminSecret = (await page.getByTestId('totp-secret').first().textContent())?.trim() ?? ''
  expect(adminSecret).toMatch(/^[A-Z2-7]{16,}$/)

  // A wrong code is rejected.
  await page.locator('input[name="code"]:visible').fill('000000')
  await page.getByRole('button', { name: 'Turn on two-factor sign-in' }).click()
  await expect(page.getByText(/didn.t match/).first()).toBeVisible()

  await page.locator('input[name="code"]:visible').fill(await freshTotp(adminSecret))
  await page.getByRole('button', { name: 'Turn on two-factor sign-in' }).click()
  await expect(page).toHaveURL(/\/admin\/payouts$/, { timeout: 15_000 })
})

test('admin collects the COD commission and it is audited', async ({ page }) => {
  expect(adminSecret).not.toBe('')
  // New session: password first, then the authenticator code.
  await signIn(page, 'admin@krafft.test', '/admin/payouts', /\/mfa\?next=%2Fadmin%2Fpayouts/)
  await page.locator('input[name="code"]:visible').fill(await freshTotp(adminSecret))
  await page.getByRole('button', { name: 'Verify' }).click()
  await expect(page).toHaveURL(/\/admin\/payouts$/, { timeout: 15_000 })
  const row = page.locator('li:visible', { hasText: 'Nakshi Ghor' }).filter({ hasText: 'Owes' }).first()
  await expect(row).toContainText('Owes: ৳114')
  await row.getByLabel('Transaction ID').fill('BKASH-TRX-1')
  await row.getByRole('button', { name: 'Record collection' }).click()
  await expect(page.getByText('Collection recorded.').first()).toBeVisible()

  await page.goto('/admin/activity')
  await expect(page.getByText('Recorded collection').first()).toBeVisible()
  await expect(page.getByText(/৳114.*BKASH-TRX-1/).first()).toBeVisible()
})
