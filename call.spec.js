import { expect, test } from '@playwright/test'

test('invites and device recovery fit phone and tablet screens', async ({ context, page }) => {
  await context.routeWebSocket(/^wss:/, () => {})
  await page.setViewportSize({ width: 390, height: 784 })
  await page.goto('/#incomplete')
  await expect(page.getByRole('heading', { name: 'Incomplete link' })).toBeVisible()
  await page.getByText('Back to home').click()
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
  await page.getByRole('button', { name: 'Camera' }).click()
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

test('theme follows the system until changed in settings', async ({ context, page }) => {
  await context.routeWebSocket(/^wss:/, () => {})
  const root = page.locator('html')
  const chooseTheme = async name => {
    await page.getByRole('button', { name: 'Start a call' }).click()
    await page.getByRole('button', { name: 'Settings' }).click()
    await page.getByLabel('Theme').selectOption(name)
    await page.getByText('Done', { exact: true }).click()
    await page.getByRole('button', { name: 'Leave' }).click()
    await expect(page.getByRole('button', { name: 'Start a call' })).toBeVisible()
  }
  const light = 'rgb(255, 255, 255)'
  const dark = 'rgb(17, 20, 29)'

  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  await expect(root).toHaveCSS('background-color', light)
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(root).toHaveCSS('background-color', dark)

  await chooseTheme('Light')
  await expect(root).toHaveCSS('background-color', light)
  await page.emulateMedia({ colorScheme: 'light' })
  await chooseTheme('Dark')
  await expect(root).toHaveCSS('background-color', dark)
  await chooseTheme('System')
  await expect(root).toHaveCSS('background-color', light)
})

test('three people can join by link, mute, stop video and leave', async ({ context, page }) => {
  // Route public Nostr traffic in memory. Trystero and WebRTC still run in each tab.
  const subscriptions = new Map()
  await context.routeWebSocket(/^wss:/, socket => {
    socket.onClose(() => subscriptions.delete(socket))
    socket.onMessage(message => {
      const [type, data, filter] = JSON.parse(message)
      if (type === 'REQ') {
        subscriptions.set(socket, { id: data, topics: filter['#x'] })
        socket.send(JSON.stringify(['EOSE', data]))
      } else if (type === 'EVENT') {
        for (const [peer, { id, topics }] of subscriptions) {
          if (topics.includes(data.tags[0][1])) peer.send(JSON.stringify(['EVENT', id, data]))
        }
      }
    })
  })

  await context.addInitScript(() => {
    window.rollbacks = 0
    window.RTCPeerConnection = class extends RTCPeerConnection {
      constructor(config) {
        // Check the production ICE configuration without contacting public servers in tests.
        super({ ...config, iceServers: [] })
        window.iceUrls = config.iceServers.flatMap(server => server.urls)
      }

      setLocalDescription(...args) {
        // Safari can leave remote tracks muted after rolling back simultaneous media offers.
        if (args[0]?.type === 'rollback') window.rollbacks++
        return super.setLocalDescription(...args)
      }
    }
  })

  await page.goto('/')
  await page.getByRole('button', { name: 'Start a call' }).click()
  await expect(page.locator('#audio')).toHaveAttribute('aria-pressed', 'true')
  await context.grantPermissions(['camera', 'microphone', 'clipboard-read', 'clipboard-write'])
  const settings = tab => tab.getByRole('button', { name: 'Settings' })
  await expect(page.locator('figcaption')).toBeHidden()
  await settings(page).click()
  await page.getByLabel('Show connection indicators').check()
  await page.getByText('Done', { exact: true }).click()
  await page.getByText('Copy call link').click()
  await expect(page.getByText('Link copied!')).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toBe(page.url())

  const second = await context.newPage()
  await second.goto(link)
  await expect(second.locator('video')).toHaveCount(0)
  await second.getByText('Join call', { exact: true }).click()
  const self = page.locator('figure').first()
  await expect(self).toHaveCSS('position', 'absolute')
  const third = await context.newPage()
  await third.goto('/')
  await third.getByLabel('Call link', { exact: true }).fill(page.url())
  await third.getByRole('button', { name: 'Join' }).click()

  for (const tab of [page, second, third]) {
    await expect.poll(() => tab.locator('video').evaluateAll(videos =>
      videos.filter(v => !v.paused && v.videoWidth && v.srcObject.getAudioTracks().length).length
    ), { timeout: 15000 }).toBe(3)
    await expect(tab.locator('figcaption:visible')).toHaveCount(0)
    if (tab !== page) {
      await expect(tab.locator('.connection:visible')).toHaveCount(0)
      await settings(tab).click()
      await tab.getByLabel('Show connection indicators').check()
      await tab.getByText('Done', { exact: true }).click()
    }
    const direct = /^Direct · \d+ ms$/
    await expect(tab.locator('.connection:visible')).toHaveText([direct, direct])
    expect(await tab.evaluate(() => window.rollbacks)).toBe(0)
    expect(await tab.evaluate(() => window.iceUrls)).toEqual(expect.arrayContaining([
      expect.stringMatching(/^stun:/),
      expect.stringMatching(/^turn:/),
      expect.stringMatching(/^turns:.*:443\?transport=tcp$/),
    ]))
  }
  await expect(self).toHaveCSS('position', 'relative')
  await expect(page.locator('#grid')).toHaveAttribute('data-layout', 'sidebar')
  await expect(page.locator('#waiting')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Copy link' })).toBeVisible()
  const chooseLayout = async name => {
    await settings(page).click()
    await page.getByRole('radio', { name }).check()
    await page.getByText('Done', { exact: true }).click()
  }
  await chooseLayout('Spotlight')
  await expect(page.locator('figure:visible')).toHaveCount(1)
  await expect(self).toBeHidden()
  await expect(second.locator('figure:visible')).toHaveCount(3)
  await expect(page.locator('video').evaluateAll(videos => videos.every(v => !v.paused))).resolves.toBe(true)

  await chooseLayout('Sidebar')
  await expect(page.locator('figure:visible')).toHaveCount(3)
  const widths = () => page.locator('figure').evaluateAll(tiles => tiles.map(tile => tile.clientWidth))
  const [previewWidth, ...guests] = await widths()
  expect(Math.max(...guests)).toBeGreaterThan(previewWidth)
  await chooseLayout('Tiled')
  expect(new Set(await widths()).size).toBe(1)

  await settings(second).click()
  await second.getByLabel('Show names').check()
  await second.getByLabel('Show connection indicators').uncheck()
  await second.keyboard.press('Escape')
  await expect(second.locator('figcaption:visible')).toHaveCount(3)
  await expect(second.locator('.connection:visible')).toHaveCount(0)
  await page.getByLabel('Microphone').click()
  await expect(second.getByText(/Muted/)).toBeVisible()

  // Safari mutes the first tab's capture tracks when a second tab starts capturing.
  const preview = page.locator('video').first()
  const interrupt = muted => preview.evaluate((video, muted) => {
    const [camera] = video.srcObject.getVideoTracks()
    Object.defineProperty(camera, 'muted', { configurable: true, value: muted })
    camera.dispatchEvent(new Event(muted ? 'mute' : 'unmute'))
  }, muted)
  await interrupt(true)
  await expect(preview).toBeHidden()
  await expect(page.getByText(/another tab/i)).toBeVisible()
  await expect(third.locator('video:visible')).toHaveCount(2)
  await interrupt(false)
  await expect(preview).toBeVisible()
  await expect(page.getByText(/another tab/i)).toBeHidden()
  await expect(third.locator('video:visible')).toHaveCount(3)

  await interrupt(true)
  await page.getByLabel('Camera').click()
  await expect(preview).toBeVisible()
  await expect(preview.evaluate(v => v.srcObject.getVideoTracks().length)).resolves.toBe(1)
  await expect(page.getByLabel('Microphone')).toHaveAttribute('aria-pressed', 'false')
  await expect(third.locator('video:visible')).toHaveCount(3)
  await page.getByLabel('Camera').click()
  await expect(third.locator('video:visible')).toHaveCount(2)
  await expect(page.locator('video').first().evaluate(v => v.srcObject.getTracks().every(t => !t.enabled))).resolves.toBe(true)
  await page.getByRole('button', { name: 'Leave' }).click()
  await expect(page.getByRole('button', { name: 'Start a call' })).toBeVisible()
  await expect(second.locator('video')).toHaveCount(2)
  await expect(second.locator('figure').first()).toHaveCSS('position', 'absolute')

  await settings(second).click()
  await second.getByLabel('Show connection indicators').check()
  await second.getByText('Done', { exact: true }).click()
  await expect(second.locator('.connection:visible')).toHaveText([/^Direct · \d+ ms$/])

  // Simulate the remaining guest switching to TURN on their end only.
  await second.evaluate(() => {
    RTCPeerConnection.prototype.getStats = async () => new Map([
      ['transport', { type: 'transport', selectedCandidatePairId: 'active' }],
      ['active', { type: 'candidate-pair', localCandidateId: 'a', remoteCandidateId: 'b', currentRoundTripTime: 0.083 }],
      ['a', { candidateType: 'host' }],
      ['b', { candidateType: 'relay' }],
    ])
  })
  await expect(second.locator('.connection:visible')).toHaveText(['TURN · 83 ms'])
})
