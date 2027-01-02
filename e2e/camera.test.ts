import { expect, test } from '@playwright/test'
import { blockRelays, fakePhoneCameras, fakeRelays, spyOnWebRTC } from './browser.mock.ts'
import { button, expectConnected, joinCall, startCall, type Video } from './call.test.utils.ts'

test('switching cameras reaches every guest and keeps the microphone muted', async ({ context, page }) => {
  await fakeRelays(context)
  await spyOnWebRTC(context)
  await fakePhoneCameras(page)
  await startCall(page)
  const second = await joinCall(context, page.url())
  const third = await joinCall(context, page.url())
  await expectConnected(page, second, third)
  const preview = page.locator('video').first()

  await button(page, 'Microphone').click()
  await button(page, 'Switch to back camera').click()
  await expect(preview).toHaveCSS('transform', 'none')
  for (const guest of [second, third]) {
    await expect.poll(() => guest.locator('video').evaluateAll((videos: Video[]) => videos.some(v => v.videoWidth === 320))).toBe(true)
  }
  await expect(button(page, 'Microphone')).toHaveAttribute('aria-pressed', 'false')
  await button(page, 'Switch to front camera').click()
  await expect(preview).not.toHaveCSS('transform', 'none')
  await expect(button(page, 'Switch to back camera')).toBeEnabled()
})

test('a failed camera switch keeps the call going', async ({ context, page }) => {
  await blockRelays(context)
  await fakePhoneCameras(page)
  await startCall(page)
  const video = page.locator('video')
  const camera = button(page, 'Camera')
  const flip = button(page, 'Switch to back camera')
  const liveTracks = () => video.evaluate((v: Video) => v.srcObject.getTracks().filter(t => t.readyState === 'live').map(t => t.kind).sort())

  await page.evaluate(() => {
    window.brokenCameras = 'rear'
  })
  await flip.click()
  await expect(page.getByText('Could not switch cameras.')).toBeVisible()
  await expect(flip).toBeEnabled()
  await expect(video).toBeVisible()
  expect(await liveTracks()).toEqual(['audio', 'video'])

  await page.evaluate(() => {
    window.brokenCameras = 'all'
  })
  await flip.click()
  await expect(page.getByText('Check your device permissions.')).toBeVisible()
  await expect(camera).toHaveAttribute('aria-pressed', 'false')
  await expect(camera).toBeEnabled()
  await expect(flip).toBeDisabled()
  await expect(button(page, 'Microphone')).toHaveAttribute('aria-pressed', 'true')
  await expect(video).toBeHidden()
  expect(await liveTracks()).toEqual(['audio'])

  await page.evaluate(() => {
    window.brokenCameras = null
  })
  await camera.click()
  await expect(video).toBeVisible()
  expect(await liveTracks()).toEqual(['audio', 'video'])
})

test('an interrupted camera can resume or be turned off', async ({ context, page }) => {
  await fakeRelays(context)
  await spyOnWebRTC(context)
  await fakePhoneCameras(page)
  await startCall(page)
  const guest = await joinCall(context, page.url())
  await expectConnected(page, guest)
  const preview = page.locator('video').first()
  const camera = button(page, 'Camera')
  await button(page, 'Microphone').click()

  // Safari mutes the first tab's capture tracks when a second tab starts capturing.
  const interrupt = (muted: boolean) => preview.evaluate((video: Video, muted) => {
    const [camera] = video.srcObject.getVideoTracks()
    Object.defineProperty(camera, 'muted', { configurable: true, value: muted })
    camera.dispatchEvent(new Event(muted ? 'mute' : 'unmute'))
  }, muted)
  await interrupt(true)
  await expect(preview).toBeHidden()
  await expect(page.getByText(/another tab/i)).toBeVisible()
  await expect(guest.locator('video:visible')).toHaveCount(1)
  await interrupt(false)
  await expect(preview).toBeVisible()
  await expect(page.getByText(/another tab/i)).toBeHidden()
  await expect(guest.locator('video:visible')).toHaveCount(2)

  await interrupt(true)
  await camera.click()
  await expect(preview).toBeVisible()
  await expect(preview.evaluate((v: Video) => v.srcObject.getVideoTracks().length)).resolves.toBe(1)
  await expect(button(page, 'Microphone')).toHaveAttribute('aria-pressed', 'false')
  await expect(guest.locator('video:visible')).toHaveCount(2)
  await camera.click()
  await expect(button(page, 'Switch to back camera')).toBeDisabled()
  await expect(guest.locator('video:visible')).toHaveCount(1)
  await expect(preview.evaluate((v: Video) => v.srcObject.getTracks().every(t => !t.enabled))).resolves.toBe(true)
})
