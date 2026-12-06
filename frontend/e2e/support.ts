import { test as base, expect, type Page } from '@playwright/test'

/**
 * The browser-only version moves its sample month so that it ends today. The tests fix the clock
 * just after the month's own end (21:10 on 2 December 2026), so the data keeps the dates and
 * figures they check.
 */
export const test = base.extend({
  page: async ({ page }, provide) => {
    await page.clock.setFixedTime(new Date('2026-12-02T22:00:00Z'))
    await provide(page)
  },
})

export const APP_NAME = 'Manchester Air Pollution Tracker'

/**
 * Signs in with the demo account (prefilled in demo builds) and waits for the dashboard. Map tiles
 * are refused, so the tests never depend on OpenStreetMap and see the map's offline fallback.
 */
export async function signIn(page: Page): Promise<void> {
  await page.route('https://tile.openstreetmap.org/**', (route) => route.abort())
  await page.goto('/')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Air quality level' })).toBeVisible()
}

export async function openPage(page: Page, name: 'Dashboard' | 'Readings' | 'Import data'): Promise<void> {
  const navigation = page.getByRole('navigation').first()
  const toggle = navigation.getByRole('button', { name: 'Toggle navigation' })
  if (await toggle.isVisible()) {
    await toggle.click()
  }
  await navigation.getByRole('button', { name }).click()
}
