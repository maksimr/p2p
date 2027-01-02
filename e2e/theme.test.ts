import { expect, test } from '@playwright/test'
import { blockRelays } from './browser.mock.ts'

test('theme follows the system until changed at home or in a call', async ({ context, page }) => {
  await blockRelays(context)
  const root = page.locator('html')
  const theme = page.getByLabel('Theme')
  const light = 'rgb(255, 255, 255)'
  const dark = 'rgb(17, 20, 29)'

  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  await expect(root).toHaveCSS('background-color', light)
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(root).toHaveCSS('background-color', dark)

  await page.getByRole('banner').getByRole('combobox', { name: 'Theme' }).click()
  await expect(page.locator('select:open')).toBeVisible()
  await page.keyboard.press('Escape')
  await theme.selectOption('Light')
  await page.reload()
  await expect(root).toHaveCSS('background-color', light)

  await page.emulateMedia({ colorScheme: 'light' })
  await page.getByRole('button', { name: 'Start a call' }).click()
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(theme).toHaveValue('light')
  await theme.selectOption('Dark')
  await page.getByText('Done', { exact: true }).click()
  await page.getByRole('button', { name: 'Leave' }).click()
  await expect(page.getByRole('button', { name: 'Start a call' })).toBeVisible()
  await expect(root).toHaveCSS('background-color', dark)
  await theme.selectOption('System')
  await expect(root).toHaveCSS('background-color', light)
})
