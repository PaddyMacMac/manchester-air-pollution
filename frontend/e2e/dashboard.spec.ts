import { expect } from '@playwright/test'
import { signIn, test } from './support.ts'

/**
 * Figures of the bundled month: 7,120 readings from 10 Manchester locations, 3 November to 2 December
 * 2026, ending with the 100 readings of the 2 December export. data/generate_month.py makes the month.
 */
test.beforeEach(async ({ page }) => {
  await signIn(page)
})

test('grades nitrogen dioxide against the WHO guideline', async ({ page }) => {
  await expect(page.locator('.hero-band')).toHaveText('Warning')
  await expect(page.getByRole('img', { name: '2409 safe, 3415 warning and 1296 high readings' })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Locations above safe' })).toContainText('10 of 10')
  await expect(page.getByRole('group', { name: 'Calibration checks' })).toContainText('22')
  await expect(page.getByRole('heading', { name: 'Nitrogen dioxide by hour of day' })).toBeVisible()
})

test('rates the same readings safe under the UK Daily Air Quality Index', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Health levels from' }).selectOption('UK_DAQI')

  await expect(page.locator('.hero-band')).toHaveText('Safe')
  await expect(page.getByRole('img', { name: '7120 safe, 0 warning and 0 high readings' })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Health levels from UK Daily Air Quality Index' }).first()).toBeVisible()
})

test('grades PM2.5 and explains variables without health levels', async ({ page }) => {
  const variable = page.getByRole('combobox', { name: 'Environmental variable' })
  await variable.selectOption('PM2_5')
  await expect(page.getByRole('img', { name: '5074 safe, 1451 warning and 595 high readings' })).toBeVisible()
  // Bonfire Night smoke and the cold spell reach the UK index's warning and high bands.
  await page.getByRole('combobox', { name: 'Health levels from' }).selectOption('UK_DAQI')
  await expect(page.getByRole('img', { name: '7022 safe, 34 warning and 64 high readings' })).toBeVisible()

  await variable.selectOption('TEMPERATURE')
  await expect(page.locator('.hero-band')).toHaveText('No health levels')
  await expect(page.getByText('Temperature has no health levels in this guide', { exact: false }).first()).toBeVisible()
})

test('shows the reading behind an hour-of-day cell', async ({ page }) => {
  await page.getByRole('button', { name: /^Urban roadside, 08:00:/ }).hover()

  const tooltip = page.getByRole('status').filter({ hasText: 'Urban roadside, 08:00–08:59' })
  await expect(tooltip).toBeVisible()
  await expect(tooltip).toContainText('µg/m³')
})

test('searches the prefilled locations and narrows the dashboard to them', async ({ page }) => {
  await page.getByRole('button', { name: /All locations \(10\)/ }).click()
  await page.getByRole('searchbox', { name: 'Search locations' }).fill('salford')
  await expect(page.getByRole('group', { name: 'Locations' }).getByRole('checkbox')).toHaveCount(1)
  await page.getByRole('button', { name: 'Only these 1' }).click()
  await page.keyboard.press('Escape')

  await expect(page.getByRole('button', { name: 'Location Regent Road, Salford' })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Readings' })).toContainText('from 1 location')
})

test('unticks one location', async ({ page }) => {
  await page.getByRole('button', { name: /All locations/ }).click()
  await page.getByRole('checkbox', { name: /Princess Road/ }).uncheck()
  await page.keyboard.press('Escape')

  await expect(page.getByRole('group', { name: 'Readings' })).toContainText('from 9 locations')
})

test('prefills the dates and narrows them to the morning rush hour', async ({ page }) => {
  await expect(page.getByLabel('From (UK time)')).toHaveValue('2026-11-03T00:02')
  await expect(page.getByLabel('To (UK time)')).toHaveValue('2026-12-02T21:10')

  await page.getByLabel('From (UK time)').fill('2026-12-02T07:00')
  await page.getByLabel('To (UK time)').fill('2026-12-02T09:59')
  await expect(page.getByRole('group', { name: 'Time covered (UK)' })).toContainText('07:18–08:38')

  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.getByRole('group', { name: 'Readings' })).toContainText('7,120')
})

test('narrows the month with the quick dates and fits the time interval to them', async ({ page }) => {
  const readings = page.getByRole('group', { name: 'Readings' })
  const interval = page.getByRole('combobox', { name: 'Time interval' })
  const plotted = (phrase: string) => page.getByText(`µg/m³, ${phrase} · same scale on every chart · UK time`, { exact: true })
  await expect(interval.locator('option:checked')).toHaveText('Automatic: daily averages')
  await expect(plotted('daily averages')).toBeVisible()

  await page.getByRole('button', { name: '24 hours' }).click()
  await expect(page.getByLabel('From (UK time)')).toHaveValue('2026-12-01T21:10')
  await expect(readings).toContainText('189')
  await expect(interval.locator('option:checked')).toHaveText('Automatic: every reading')
  await expect(plotted('every reading')).toBeVisible()

  await page.getByRole('button', { name: '7 days' }).click()
  await expect(page.getByLabel('From (UK time)')).toHaveValue('2026-11-25T21:10')
  await expect(readings).toContainText('1,629')
  await expect(plotted('hourly averages')).toBeVisible()

  await interval.selectOption('DAY')
  await expect(plotted('daily averages')).toBeVisible()
  await expect(page.locator('.site-tile-chart')).toHaveCount(10)
  await page.getByRole('button', { name: 'All data' }).click()
  await expect(readings).toContainText('7,120')
})

test('shows every site together on one scale, highest average first', async ({ page }) => {
  const grid = page.getByRole('list', { name: 'Nitrogen dioxide at each site, highest average first' })
  const tiles = grid.getByRole('listitem')
  await expect(tiles).toHaveCount(10)
  await expect(tiles.first()).toContainText('Mancunian Way')
  await expect(tiles.first()).toContainText('39.2 µg/m³')
  await expect(tiles.first()).toContainText('Warning')
  await expect(tiles.last()).toContainText('Trafford Road')
  await expect(tiles.last()).toContainText('28.5 µg/m³')
  await expect(page.getByRole('list', { name: 'Lines on each chart' })).toContainText('Average of all 10 sites')

  // Hovering a site's chart gives that day's figures, against the average of all sites.
  const firstChart = page.locator('.site-tile-chart').first()
  await firstChart.evaluate((chart) => chart.scrollIntoView({ block: 'center' }))
  await firstChart.hover()
  const details = page.locator('.chart-tooltip').filter({ hasText: 'Average of all sites' })
  await expect(details).toContainText('Mancunian Way')
  await expect(details).toContainText('µg/m³')

  // The table twin: a column for each site, in the grid's order, and one for all sites.
  const card = page.locator('.site-card')
  await card.getByTitle('Show as table').click()
  const headers = card.getByRole('columnheader')
  await expect(headers).toHaveCount(12)
  await expect(headers.nth(1)).toContainText('Mancunian Way')
  await expect(headers.last()).toContainText('All sites')
})

test('opens one site from the grid, with its figures beside the list that picks it', async ({ page }) => {
  const princess = page.getByRole('button', { name: 'Princess Road', exact: true })
  await expect(princess).toHaveAccessibleDescription('Select a site to see it on its own')
  await princess.click()
  const site = page.getByRole('combobox', { name: 'Site shown' })
  await expect(site).toHaveValue('MCR-007')
  await expect(site).toBeFocused()
  const figures = page.getByLabel('Figures for Princess Road / Moss Side')
  await expect(figures).toContainText('25.0 µg/m³')
  await expect(figures).toContainText('39.2 µg/m³')
  await expect(figures).toContainText('155.0 µg/m³')
  await expect(page.getByRole('list', { name: 'Lines on the chart' })).toContainText('Average of all 10 sites')

  // Highest average first in the list too, and back to every site with one switch.
  await expect(site.locator('option').first()).toHaveText(/^Mancunian Way: 39\.2/)
  await site.selectOption('MCR-001')
  await expect(page.getByLabel('Figures for Oxford Road / Whitworth Park')).toContainText('39.1 µg/m³')
  await page.getByRole('group', { name: 'Sites shown' }).getByText('All sites').click()
  await expect(page.locator('.site-tile')).toHaveCount(10)
})

test('keeps the variable at hand while scrolling down to the charts', async ({ page }) => {
  const bar = page.getByRole('region', { name: 'Current filters' })
  await expect(bar).toHaveCount(0)

  await page.getByRole('heading', { name: 'When and where is it worst?' }).scrollIntoViewIfNeeded()
  await expect(bar).toBeVisible()
  await expect(bar).toContainText('All locations (10)')
  await bar.getByRole('combobox', { name: 'Variable shown on the charts' }).selectOption('PM2_5')
  await expect(page.getByRole('heading', { name: 'Fine particulate matter (PM2.5) by hour of day' })).toBeVisible()

  await bar.getByRole('button', { name: 'All filters' }).click()
  await expect(page.getByRole('combobox', { name: 'Environmental variable' })).toBeInViewport()
  await expect(page.getByRole('combobox', { name: 'Environmental variable' })).toHaveValue('PM2_5')
})

test('maps the sensors with their latest readings and Manchester landmarks', async ({ page }) => {
  const map = page.getByRole('region', { name: 'Map of 10 sensor locations' })
  // Landmarks are named where there is room once the sensors are; these two always have it.
  await expect(map.getByText('Piccadilly station')).toBeVisible()
  await expect(map.getByText('Old Trafford')).toBeVisible()
  await expect(page.getByText('The street map could not load here')).toBeVisible()

  await map.getByRole('button', { name: 'Princess Road / Moss Side: latest 25.0 µg/m³, safe' }).click()
  const popup = page.locator('.leaflet-popup')
  await expect(popup).toContainText('Latest25.0 µg/m³ at 21:01')
  await expect(popup).toContainText('Average39.2 µg/m³')

  await page.getByRole('group', { name: 'Show on the map' }).getByText('Average').click()
  await expect(map.getByRole('button', { name: 'Princess Road / Moss Side: average 39.2 µg/m³, warning' })).toBeVisible()
})

test('keeps the search and filter fields with the charts they change, and leads to them', async ({ page }) => {
  const sites = page.getByRole('region', { name: 'How has each site changed over time?' })
  await expect(sites.getByRole('heading', { name: 'Search and filter' })).toBeVisible()
  await expect(sites.getByRole('heading', { name: 'Nitrogen dioxide over time' })).toBeVisible()

  const scope = page.getByRole('note', { name: 'What these figures are for' })
  await expect(scope).toContainText('Nitrogen dioxide')
  await expect(scope).toContainText('All locations (10)')
  await scope.getByRole('button', { name: 'Change filters' }).click()
  await expect(sites.getByRole('combobox', { name: 'Environmental variable' })).toBeInViewport()
})
