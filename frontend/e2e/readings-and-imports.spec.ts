import { fileURLToPath } from 'node:url'
import { expect } from '@playwright/test'
import { openPage, signIn, test } from './support.ts'

const SAMPLE_EXPORT = fileURLToPath(new URL('../src/api/demo/sample-readings.csv', import.meta.url))

test.beforeEach(async ({ page }) => {
  await signIn(page)
})

test('pages through the readings and leaves out calibration checks on request', async ({ page }) => {
  await openPage(page, 'Readings')

  await expect(page.getByRole('heading', { level: 1, name: 'Readings' })).toBeVisible()
  const pages = page.getByRole('navigation', { name: 'Pages' })
  await expect(pages).toContainText('1–25 of 7,120')
  await expect(page.locator('.readings-table tbody tr')).toHaveCount(25)

  await page.getByRole('switch', { name: 'Include CHECK_CAL readings' }).uncheck()
  await expect(pages).toContainText('1–25 of 7,098')
  await expect(page.getByRole('table').getByText('CHECK_CAL')).toHaveCount(0)
})

test('filters the readings by the level of the chosen variable', async ({ page }) => {
  await openPage(page, 'Readings')

  await page.getByRole('combobox', { name: 'Level of Nitrogen dioxide' }).selectOption('HIGH')
  await expect(page.getByRole('navigation', { name: 'Pages' })).toContainText('1–25 of 1,296')
  await expect(page.getByRole('table').getByTitle('High: above the high level').first()).toBeVisible()

  await page.getByRole('combobox', { name: 'Environmental variable' }).selectOption('TEMPERATURE')
  await expect(page.getByRole('combobox', { name: 'Level of Temperature' })).toBeDisabled()
  await expect(page.getByRole('navigation', { name: 'Pages' })).toContainText('of 7,120')
})

test('marks readings above the safe level in the table', async ({ page }) => {
  await openPage(page, 'Readings')

  await expect(page.getByRole('list', { name: 'Levels marked in the table' })).toBeVisible()
  await expect(page.locator('.readings-table td.table-warning').first()).toBeVisible()
})

test('importing the sample export again stores nothing new', async ({ page }) => {
  await openPage(page, 'Import data')

  await page.locator('input[type="file"]').setInputFiles(SAMPLE_EXPORT)
  await page.getByRole('button', { name: 'Import file' }).click()

  const outcome = page.locator('.import-outcome')
  await expect(outcome).toContainText('Succeeded')
  await expect(outcome.getByRole('group', { name: 'Lines read' })).toContainText('100')
  await expect(outcome.getByRole('group', { name: 'New readings stored' })).toContainText('0')
  await expect(outcome.getByRole('group', { name: 'Already stored (skipped)' })).toContainText('100')
  await expect(page.getByRole('region', { name: 'Recent imports' }).getByRole('row')).toHaveCount(3)
})
