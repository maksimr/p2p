import { chromium, expect } from '@playwright/test'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
try {
  await server.listen()
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 850 }, deviceScaleFactor: 2, colorScheme: 'light' })
    await page.goto(new URL('/scripts/mockups/pages/', server.resolvedUrls!.local[0]).href)
    for (const device of ['phone', 'tablet']) {
      const frame = page.frameLocator('#' + device)
      await frame.getByRole('button', { name: 'Settings' }).click()
      await frame.getByLabel('Show names').check()
      await frame.getByRole('button', { name: 'Done' }).click()
      await expect(frame.locator('figcaption:visible')).toHaveText(['You', 'Guest 1', 'Guest 2'])
      await frame.locator('video').evaluateAll(async (videos: HTMLVideoElement[]) => {
        await document.fonts.ready
        for (const video of videos) {
          const image = new Image()
          image.src = video.poster
          await image.decode()
        }
      })
    }
    await page.mouse.move(0, 0)
    await page.screenshot({ path: 'dist/mockups.png', omitBackground: true })
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
