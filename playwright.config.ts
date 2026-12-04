import { defineConfig, devices } from '@playwright/test'

/**
 * Browser smoke + accessibility tests against a production build.
 * They cover everything that works without a database (auth pages, seller
 * landing, legal pages, cart, routing, security headers, CSP + hydration).
 */
const PORT = 3100
const env = {
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://e2e-placeholder.supabase.co',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'e2e-placeholder-anon-key-000000000000',
  NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}`,
}

export default defineConfig({
  testDir: './e2e',
  // Signed-in flows need a local Supabase stack (CI job e2e-flows).
  testIgnore: process.env.E2E_FLOWS ? [] : ['**/flows.spec.ts'],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env,
  },
})
