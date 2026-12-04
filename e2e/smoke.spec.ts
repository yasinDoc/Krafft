import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const PUBLIC_PAGES = ['/login', '/signup', '/forgot-password', '/sell', '/cart', '/terms', '/privacy', '/refunds', '/seller-terms', '/about']

test.describe('public pages', () => {
  for (const path of PUBLIC_PAGES) {
    test(`${path} renders without console errors and passes axe`, async ({ page }) => {
      const errors: string[] = []
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text())
      })
      page.on('pageerror', (e) => errors.push(e.message))

      const res = await page.goto(path)
      expect(res?.status()).toBe(200)
      // Role queries skip React's hidden streaming placeholder (a transient duplicate <h1>).
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

      const a11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      expect(a11y.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([])

      // Ignore failures to reach the placeholder Supabase project; anything else is a bug.
      expect(errors.filter((e) => !/supabase|Failed to fetch|ERR_NAME_NOT_RESOLVED/i.test(e))).toEqual([])
    })
  }
})

test('pages send a nonce-based CSP and the page still hydrates', async ({ page }) => {
  const res = await page.goto('/signup')
  const csp = res?.headers()['content-security-policy'] ?? ''
  const nonce = csp.match(/'nonce-([^']+)'/)?.[1]
  expect(nonce).toBeTruthy()
  expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/)
  expect(res?.headers()['x-frame-options']).toBe('DENY')
  expect(res?.headers()['strict-transport-security']).toContain('max-age=')

  // Every script carries the nonce.
  const scriptNonces = await page.locator('script').evaluateAll((els) => els.map((e) => (e as HTMLScriptElement).nonce))
  expect(scriptNonces.length).toBeGreaterThan(0)
  expect(scriptNonces.every((n) => n === nonce)).toBe(true)

  // Hydrated: client-side validation shows field errors. Retry the click in
  // case it landed before hydration finished (slow CI runners).
  await expect(async () => {
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByText('Name must be at least 2 characters.')).toBeVisible({ timeout: 1000 })
  }).toPass({ timeout: 20_000 })
  await expect(page.getByText('Password must be at least 8 characters.')).toBeVisible()
})

test('nonces differ per request', async ({ request }) => {
  const a = (await request.get('/login')).headers()['content-security-policy']
  const b = (await request.get('/login')).headers()['content-security-policy']
  expect(a).not.toEqual(b)
})

test('protected areas redirect to sign-in with a safe return path', async ({ page }) => {
  for (const path of ['/orders', '/checkout', '/creator', '/admin', '/account']) {
    await page.goto(path)
    await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path).replace(/\//g, '%2F')}`))
  }
})

test('open redirects are refused on sign-in', async ({ page }) => {
  await page.goto('/login?next=https://evil.example')
  await expect(page.locator('input[name="next"]')).toHaveValue('/')
})

test('unknown pages return 404', async ({ page }) => {
  const res = await page.goto('/this-does-not-exist')
  expect(res?.status()).toBe(404)
  await expect(page.getByRole('heading', { name: /couldn.t find that page/i })).toBeVisible()
})

test('cron endpoint rejects unauthenticated calls', async ({ request }) => {
  expect((await request.get('/api/cron/expire-orders')).status()).toBe(401)
})

test('empty cart offers a way back to shopping', async ({ page }) => {
  await page.goto('/cart')
  await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Start shopping' })).toHaveAttribute('href', '/products')
})

test('mobile menu opens as a full-height drawer and closes', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only')
  await page.goto('/terms')
  await page.getByRole('button', { name: 'Open menu' }).click()
  const dialog = page.getByRole('dialog', { name: 'Menu' })
  await expect(dialog).toBeVisible()
  const box = await dialog.locator('nav').boundingBox()
  expect(box?.height).toBeGreaterThan(500)
  await page.getByRole('button', { name: 'Close menu' }).click()
  await expect(dialog).toBeHidden()
})

test('auth forms never put credentials in the URL, even before hydration', async ({ browser }) => {
  // JavaScript disabled = the worst case of submitting before hydration.
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  for (const path of ['/login', '/signup']) {
    await page.goto(path)
    await page.locator('input[name="email"]').fill('someone@example.com')
    await page.locator('input[name="password"]').fill('super-secret-pass')
    await page.locator('button[type="submit"]').click()
    await page.waitForLoadState()
    expect(page.url()).not.toContain('super-secret-pass')
    expect(page.url()).not.toContain('password=')
  }
  await context.close()
})

test('language switch shows the storefront in Bangla and back', async ({ page }) => {
  await page.goto('/cart')
  await expect(page.getByRole('heading', { level: 1, name: 'Your cart' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')

  const toggle = page.getByRole('button', { name: 'পাতাটি বাংলায় দেখুন' }).first()
  await page.waitForLoadState('networkidle')
  await expect(async () => {
    if (await toggle.isVisible()) await toggle.click()
    else {
      await page.getByRole('button', { name: /menu|মেনু/i }).first().click()
      await page.getByRole('button', { name: 'পাতাটি বাংলায় দেখুন' }).last().click()
    }
    await expect(page.getByRole('heading', { level: 1, name: 'আপনার কার্ট' })).toBeVisible({ timeout: 3000 })
  }).toPass({ timeout: 20_000 })
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn')

  // The choice sticks across pages (header and footer are translated everywhere).
  await page.goto('/terms')
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn')
  await expect(page.getByText('গোপনীয়তা নীতি').first()).toBeVisible()

  // Switch back so other tests in this browser context stay in English.
  await page.context().clearCookies()
  await page.goto('/cart')
  await expect(page.getByRole('heading', { level: 1, name: 'Your cart' })).toBeVisible()
})
