import { expect, test } from '@playwright/test'
import { blockRelays, fakeRelays, spyOnWebRTC } from './browser.mock.ts'
import { button, expectConnected, startCall } from './call.test.utils.ts'

test('invites and device recovery fit phone and tablet screens', async ({ context, page }) => {
  await blockRelays(context)
  await page.setViewportSize({ width: 390, height: 784 })
  await page.goto('/#incomplete')
  await expect(page.getByRole('heading', { name: 'Incomplete link' })).toBeVisible()
  await page.getByRole('link', { name: 'Back to home' }).click()
  await page.getByRole('button', { name: 'How it works' }).click()
  await expect(page.getByRole('dialog')).toBeInViewport({ ratio: 1 })
  await page.getByText('Got it').click()
  await page.goto('/#12345678-1234-1234-1234-123456789abc')
  await expect(page.getByRole('heading', { name: 'Ready to join?' })).toBeVisible()
  await page.evaluate(() => {
    const devices = navigator.mediaDevices
    const capture = devices.getUserMedia.bind(devices)
    devices.getUserMedia = () => {
      devices.getUserMedia = capture
      return Promise.reject(new DOMException('Denied', 'NotAllowedError'))
    }
  })
  await page.getByRole('button', { name: 'Join call' }).click()
  await expect(page.getByText('Mic and camera off')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Copy link' })).toBeVisible()
  await page.getByRole('button', { name: 'Camera', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Switch to back camera' })).toBeHidden()
  await expect(page.getByText('Just you here')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Copy call link' })).toBeVisible()
  for (const [width, height] of [[320, 568], [900, 636]]) {
    await page.setViewportSize({ width, height })
    await expect(page.getByRole('button', { name: 'Leave' })).toBeInViewport({ ratio: 1 })
    await page.getByRole('button', { name: 'Settings' }).click()
    await expect(page.getByRole('button', { name: 'Done' })).toBeInViewport({ ratio: 1 })
    expect(await page.getByRole('dialog').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
    await page.getByText('Done', { exact: true }).click()
  }
})

test('unsupported browsers explain why a call cannot start', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'RTCPeerConnection')
  })
  await page.goto('/')
  await button(page, 'Start a call').click()
  await expect(page.getByRole('alert')).toHaveText('Use a browser with WebRTC over HTTPS or localhost.')
  await page.goto('about:blank')
  await page.goto('/#12345678-1234-1234-1234-123456789abc')
  await button(page, 'Join call').click()
  await expect(page.getByRole('alert')).toHaveText('Use a browser with WebRTC over HTTPS or localhost.')
})

test('three people can join by link and leave', async ({ context, page }) => {
  await fakeRelays(context)
  await spyOnWebRTC(context)
  await startCall(page)
  await context.grantPermissions(['camera', 'microphone', 'clipboard-read', 'clipboard-write'])
  await button(page, 'Copy call link').click()
  await expect(page.getByText('Link copied!')).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toBe(page.url())

  const second = await context.newPage()
  await second.goto(link)
  await expect(second.locator('video')).toHaveCount(0)
  await button(second, 'Join call').click()
  const self = page.locator('figure').first()
  await expect(self).toHaveCSS('position', 'absolute')
  const third = await context.newPage()
  await third.goto('/')
  await third.getByLabel('Call link', { exact: true }).fill(link)
  await button(third, 'Join').click()
  await expectConnected(page, second, third)

  for (const tab of [page, second, third]) {
    expect(await tab.evaluate(() => window.rollbacks)).toBe(0)
    expect(await tab.evaluate(() => window.iceUrls)).toEqual(expect.arrayContaining([
      expect.stringMatching(/^stun:/),
      expect.stringMatching(/^turn:/),
      expect.stringMatching(/^turns:.*:443\?transport=tcp$/),
    ]))
  }
  await expect(self).toHaveCSS('position', 'relative')
  await expect(page.getByText('Just you here')).toBeHidden()
  await expect(button(page, 'Copy link')).toBeVisible()

  await button(page, 'Leave').click()
  await expect(button(page, 'Start a call')).toBeVisible()
  await expect(second.locator('video')).toHaveCount(2)
  await expect(second.locator('figure').first()).toHaveCSS('position', 'absolute')
})
