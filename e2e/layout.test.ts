import { expect, test } from '@playwright/test'
import { fakeRelays, spyOnWebRTC } from './browser.mock.ts'
import { button, changeSettings, expectConnected, joinCall, startCall, type Video } from './call.test.utils.ts'

test('each person chooses their own layout', async ({ context, page }) => {
  await fakeRelays(context)
  await spyOnWebRTC(context)
  await startCall(page)
  const second = await joinCall(context, page.url())
  const third = await joinCall(context, page.url())
  await expectConnected(page, second, third)
  const chooseLayout = (name: string) => changeSettings(page, dialog => dialog.getByRole('radio', { name }).check())
  const widths = () => page.locator('figure').evaluateAll(tiles => tiles.map(tile => tile.clientWidth))

  await expect(page.locator('[data-layout]')).toHaveAttribute('data-layout', 'sidebar')
  await chooseLayout('Spotlight')
  await expect(page.locator('figure:visible')).toHaveCount(1)
  await expect(page.locator('figure').first()).toBeHidden()
  await expect(second.locator('figure:visible')).toHaveCount(3)
  await expect(page.locator('video').evaluateAll((videos: Video[]) => videos.every(v => !v.paused))).resolves.toBe(true)

  await chooseLayout('Sidebar')
  await expect(page.locator('figure:visible')).toHaveCount(3)
  const [previewWidth, ...guests] = await widths()
  expect(Math.max(...guests)).toBeGreaterThan(previewWidth)
  await chooseLayout('Tiled')
  expect(new Set(await widths()).size).toBe(1)
})

test('the spotlight follows the loudest guest', async ({ context, page }) => {
  await fakeRelays(context)
  await spyOnWebRTC(context)
  await page.addInitScript(() => {
    RTCRtpReceiver.prototype.getSynchronizationSources = function () {
      return [{ audioLevel: this.track.id === window.loudTrack ? 0.5 : 0 } as RTCRtpSynchronizationSource]
    }
  })
  await startCall(page)
  const second = await joinCall(context, page.url())
  await expectConnected(page, second)
  const third = await joinCall(context, page.url())
  await expectConnected(page, second, third)
  await changeSettings(page, dialog => dialog.getByRole('radio', { name: 'Spotlight' }).check())
  const guest = (number: number) => page.locator(`video[aria-label="Guest ${number}"]`)
  await expect(guest(1)).toBeVisible()
  await expect(guest(2)).toBeHidden()

  const track = await guest(2).evaluate((v: Video) => v.srcObject.getAudioTracks()[0].id)
  await page.evaluate(id => {
    window.loudTrack = id
  }, track)
  await expect(guest(2)).toBeVisible()
  await expect(guest(1)).toBeHidden()
  await page.evaluate(() => {
    window.loudTrack = null
  })
  await page.waitForTimeout(1500) // Longer than one speaker check.
  await expect(guest(2)).toBeVisible()

  await button(third, 'Leave').click()
  await expect(guest(1)).toBeVisible()
})
