import { expect, type Page } from '@playwright/test'
import { openPage, signIn, test } from './support.ts'

/** Phone, tablet and desktop widths. */
const WIDTHS = [360, 768, 1280]

const PAGES = [
  { name: 'Dashboard', ready: '.sensor-pin' },
  { name: 'Readings', ready: '.readings-table tbody tr' },
  { name: 'Import data', ready: '.drop-zone' },
] as const

/** How far the page scrolls sideways; 0 when everything wraps or scrolls inside its own box. */
const sidewaysScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

/**
 * Icons beside text that are out of line with it: each icon's middle should sit within 1.5 px of the
 * middle of the first line of its text, on the same row, however many lines the text wraps to.
 */
const iconsOutOfLine = (page: Page) =>
  page.evaluate(() => {
    const problems: string[] = []
    const firstLine = (node: Node): DOMRect | null => {
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, {
        acceptNode: (text) => (text.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP),
      })
      const text = node.nodeType === Node.TEXT_NODE ? node : walker.nextNode()
      if (!text) return null
      const range = document.createRange()
      range.selectNodeContents(text)
      return [...range.getClientRects()].find((rect) => rect.width > 0) ?? null
    }
    for (const icon of document.querySelectorAll<HTMLElement>('.icon-chip, i.bi')) {
      if (icon.closest('.leaflet-container, .icon-chip ~ .icon-chip') || (icon.tagName === 'I' && icon.closest('.icon-chip'))) continue
      const box = icon.getBoundingClientRect()
      if (box.width === 0) continue
      let partner = icon.nextElementSibling
      // An icon-only button's label is for screen readers only and has no place on screen to line up with.
      while (partner && (!partner.textContent?.trim() || partner.classList.contains('visually-hidden'))) partner = partner.nextElementSibling
      const ownText = [...(icon.parentElement?.childNodes ?? [])].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())
      const line = partner ? firstLine(partner) : ownText ? firstLine(ownText) : null
      if (!line) continue
      const label = (icon.parentElement?.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 50)
      if (line.top >= box.bottom - 1) {
        if (icon.classList.contains('icon-chip')) problems.push(`icon above its text: "${label}"`)
        continue
      }
      if (line.bottom < box.top) continue
      // A font icon's glyph sits on the first line of its own box, which may be stretched taller.
      const glyph = icon.tagName === 'I' ? Math.min(box.height, Number.parseFloat(getComputedStyle(icon).lineHeight) || box.height) : box.height
      const offset = box.top + glyph / 2 - (line.top + line.height / 2)
      if (Math.abs(offset) > 1.5) problems.push(`icon ${Math.round(offset)} px off its text: "${label}"`)
    }
    return problems
  })

for (const width of WIDTHS) {
  test(`wraps text and lines icons up with it at ${width} pixels wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.route('https://tile.openstreetmap.org/**', (route) => route.abort())
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
    // Polled: charts and fonts settle a moment after the page appears.
    await expect.poll(() => sidewaysScroll(page), { message: 'sign-in' }).toBeLessThanOrEqual(0)
    await expect.poll(() => iconsOutOfLine(page), { message: 'sign-in' }).toEqual([])

    await signIn(page)
    for (const { name, ready } of PAGES) {
      await openPage(page, name)
      await page.locator(ready).first().waitFor()
      await expect.poll(() => sidewaysScroll(page), { message: name }).toBeLessThanOrEqual(0)
      await expect.poll(() => iconsOutOfLine(page), { message: name }).toEqual([])
    }
  })
}

test('keeps the hero icon aligned when its label wraps', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 })
  await page.route('https://tile.openstreetmap.org/**', (route) => route.abort())
  await signIn(page)
  const eyebrow = page.locator('.hero-eyebrow')
  await eyebrow.evaluate((element) => { element.style.maxWidth = '160px' })
  const lineCount = await eyebrow.evaluate((element) => {
    const text = [...element.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())
    if (!text) return 0
    const range = document.createRange()
    range.selectNodeContents(text)
    return [...range.getClientRects()].filter((rect) => rect.width > 0).length
  })
  expect(lineCount).toBeGreaterThan(1)
  await expect.poll(() => iconsOutOfLine(page), { message: 'wrapped hero label' }).toEqual([])
})
