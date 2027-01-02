import { expect, test, type Page } from '@playwright/test'
import { fakeRelays, spyOnWebRTC } from './browser.mock.ts'
import { button, changeSettings, expectConnected, joinCall, startCall } from './call.test.utils.ts'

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
