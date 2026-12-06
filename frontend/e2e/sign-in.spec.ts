import { expect } from '@playwright/test'
import { APP_NAME, signIn, test } from './support.ts'

test('shows the app name and signs in with the demo account', async ({ page }) => {
  await page.goto('/')

  await expect(page).toHaveTitle(APP_NAME)
  await expect(page.getByRole('heading', { level: 1, name: APP_NAME })).toBeVisible()
  await expect(page.getByLabel('Username')).toHaveValue('demo')
  const note = page.getByRole('note', { name: 'Sample account' })
  await expect(note.getByRole('term')).toHaveText(['Username', 'Password'])
  await expect(note.getByRole('definition')).toHaveText(['demo', 'demo'])

  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page.getByRole('heading', { name: 'Air quality level' })).toBeVisible()
  await expect(page.getByRole('link', { name: APP_NAME })).toBeVisible()
  await expect(page.getByRole('link', { name: 'clairetech.uk' })).toHaveAttribute('href', 'https://clairetech.uk')
})

test('keeps the session on reload and signs out', async ({ page }) => {
  await signIn(page)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Air quality level' })).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
})

test('fits a phone screen without sideways scrolling @mobile', async ({ page }) => {
  await signIn(page)

  await expect(page.locator('.hero-band')).toHaveText('Warning')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})

// Between 1200 and 1400 pixels the container is full width and the row's wider xl gutter used to
// reach 12 pixels past it, so laptops showed a sideways scrollbar on the sign-in page.
for (const width of [1280, 1366]) {
  test(`fits a ${width}-pixel laptop screen without sideways scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 })
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
}
