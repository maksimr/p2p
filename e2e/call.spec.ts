import { expect, test, type BrowserContext, type Locator, type Page } from '@playwright/test'
import { blockRelays, fakePhoneCameras, fakeRelays, spyOnWebRTC } from './fakes.ts'

// Every video in the app plays a MediaStream.
interface Video extends HTMLVideoElement { srcObject: MediaStream }

const button = (tab: Page, name: string) => tab.getByRole('button', { name, exact: true })

async function startCall(page: Page) {
  await page.goto('/')
  await button(page, 'Start a call').click()
  await expect(button(page, 'Microphone')).toHaveAttribute('aria-pressed', 'true')
}

async function joinCall(context: BrowserContext, link: string) {
  const guest = await context.newPage()
  await guest.goto(link)
  await button(guest, 'Join call').click()
  return guest
}

// Waits until each tab plays everyone's video with an audio track.
async function expectConnected(...tabs: Page[]) {
  for (const tab of tabs) {
    await expect.poll(() => tab.locator('video').evaluateAll(
      (videos: Video[]) => videos.filter(v => !v.paused && v.videoWidth && v.srcObject.getAudioTracks().length).length,
    ), { timeout: 15000 }).toBe(tabs.length)
  }
}

async function changeSettings(tab: Page, change: (dialog: Locator) => Promise<void>) {
  await button(tab, 'Settings').click()
  await change(tab.getByRole('dialog'))
  await button(tab, 'Done').click()
}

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

test('names and connection indicators appear once enabled', async ({ context, page }) => {
  await fakeRelays(context)
  await spyOnWebRTC(context)
  await startCall(page)
  await changeSettings(page, dialog => dialog.getByLabel('Show connection indicators').check())
  const guest = await joinCall(context, page.url())
  await expectConnected(page, guest)
  const names = (tab: Page) => tab.locator('figcaption:visible')
  const indicators = (tab: Page) => tab.getByTitle('Connection type and round-trip time')
  await expect(names(page)).toHaveCount(0)
  await expect(names(guest)).toHaveCount(0)
  await expect(indicators(page)).toHaveText([/^Direct · \d+ ms$/])
  await expect(indicators(guest)).toHaveCount(0)

  await changeSettings(guest, async dialog => {
    await dialog.getByLabel('Show names').check()
    await dialog.getByLabel('Show connection indicators').check()
  })
  await expect(names(guest)).toHaveText(['You', 'Guest 1'])
  await expect(indicators(guest)).toHaveText([/^Direct · \d+ ms$/])
  await button(page, 'Microphone').click()
  await expect(names(guest)).toHaveText(['You', 'Guest 1 · Muted'])

  // Simulate the connection switching to TURN on the other end only.
  await guest.evaluate(() => {
    RTCPeerConnection.prototype.getStats = async () => new Map([
      ['transport', { type: 'transport', selectedCandidatePairId: 'active' }],
      ['active', { type: 'candidate-pair', localCandidateId: 'a', remoteCandidateId: 'b', currentRoundTripTime: 0.083 }],
      ['a', { candidateType: 'host' }],
      ['b', { candidateType: 'relay' }],
    ])
  })
  await expect(indicators(guest)).toHaveText(['TURN · 83 ms'])
  await changeSettings(guest, dialog => dialog.getByLabel('Show connection indicators').uncheck())
  await expect(indicators(guest)).toHaveCount(0)
})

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
