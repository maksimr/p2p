import { expect, type BrowserContext, type Locator, type Page } from '@playwright/test'

// Every video in the app plays a MediaStream.
export interface Video extends HTMLVideoElement { srcObject: MediaStream }

export const button = (tab: Page, name: string) => tab.getByRole('button', { name, exact: true })

export async function startCall(page: Page) {
  await page.goto('/')
  await button(page, 'Start a call').click()
  await expect(button(page, 'Microphone')).toHaveAttribute('aria-pressed', 'true')
}

export async function joinCall(context: BrowserContext, link: string) {
  const guest = await context.newPage()
  await guest.goto(link)
  await button(guest, 'Join call').click()
  return guest
}

// Waits until each tab plays everyone's video with an audio track.
export async function expectConnected(...tabs: Page[]) {
  for (const tab of tabs) {
    await expect.poll(() => tab.locator('video').evaluateAll(
      (videos: Video[]) => videos.filter(v => !v.paused && v.videoWidth && v.srcObject.getAudioTracks().length).length,
    ), { timeout: 15000 }).toBe(tabs.length)
  }
}

export async function changeSettings(tab: Page, change: (dialog: Locator) => Promise<void>) {
  await button(tab, 'Settings').click()
  await change(tab.getByRole('dialog'))
  await button(tab, 'Done').click()
}
