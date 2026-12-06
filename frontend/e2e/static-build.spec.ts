import { expect } from '@playwright/test'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { APP_NAME, test } from './support.ts'

const HOST = 'https://static-host.test/'
const FOLDER = `${HOST}manchester-air-pollution/`
const MAP_TILES = 'https://tile.openstreetmap.org/'

// The static build is index.html, favicon.svg and assets/ (one plain script, with the styles in it),
// linked with relative paths. So it must run from a sub-folder of any web host, as in a cPanel
// folder or on a GitHub Pages project site. Here the browser gets the built files under such a folder.
test('the static build runs from a sub-folder of a web host', async ({ page }, testInfo) => {
  const built = new URL(`../${String(testInfo.config.metadata.staticDir)}/`, import.meta.url)
  const html = readFileSync(new URL('index.html', built), 'utf8')
  const links = [...html.matchAll(/\s(?:src|href)="([^"]+)"/g)].map(([, link]) => link)
  expect(links).toContain('./favicon.svg?v=2')
  expect(links.filter((link) => /^\.\/assets\/index-[\w-]+\.js$/.test(link))).toHaveLength(1)
  for (const link of links) {
    expect(link, 'a relative link').toMatch(/^\.\//)
    expect(existsSync(new URL(link.split('?')[0], built)), `${link} is in the build`).toBe(true)
  }

  const failures: string[] = []
  page.on('pageerror', (error) => failures.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`)
  })
  await page.route(`${MAP_TILES}**`, (route) => route.abort())
  await page.route(`${HOST}**`, (route) => {
    const url = route.request().url()
    const file = url.startsWith(FOLDER) ? new URL(url.slice(FOLDER.length).split(/[?#]/)[0] || 'index.html', built) : null
    return file && existsSync(file) && statSync(file).isFile()
      ? route.fulfill({ path: fileURLToPath(file) })
      : route.fulfill({ status: 404, body: 'Not in the build' })
  })

  await page.goto(FOLDER)
  await expect(page).toHaveTitle(APP_NAME)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Air quality level' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Sensor map' })).toBeVisible()
  expect(failures).toEqual([])
})

// Opened straight from disk (file://), a browser refuses module scripts and anything marked
// crossorigin, so the build loads one plain script and asks for no other file by script.
test('the static build also runs when its index.html is opened from disk', async ({ page }, testInfo) => {
  const built = new URL(`../${String(testInfo.config.metadata.staticDir)}/`, import.meta.url)
  const html = readFileSync(new URL('index.html', built), 'utf8')
  expect(html).not.toContain('type="module"')
  expect(html).not.toContain('crossorigin')

  const failures: string[] = []
  page.on('pageerror', (error) => failures.push(error.message))
  page.on('requestfailed', (request) => {
    if (!request.url().startsWith(MAP_TILES)) failures.push(`${request.failure()?.errorText} ${request.url()}`)
  })
  await page.route(`${MAP_TILES}**`, (route) => route.abort())

  await page.goto(new URL('index.html', built).href)
  await expect(page).toHaveTitle(APP_NAME)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Air quality level' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Sensor map' })).toBeVisible()
  await expect(page.locator('.sensor-pin')).toHaveCount(10)
  expect(await page.evaluate(() => document.fonts.check('16px bootstrap-icons'))).toBe(true)
  expect(failures).toEqual([])
})
