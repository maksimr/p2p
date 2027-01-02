import type { BrowserContext, Page, WebSocketRoute } from '@playwright/test'

// Set and read by the fakes and tests inside the page.
declare global {
  interface Window {
    brokenCameras: 'rear' | 'all' | null
    iceUrls: string[]
    loudTrack: string | null
    rollbacks: number
  }
}

// Drops public Nostr traffic for tests with one person in the call.
export function blockRelays(context: BrowserContext) {
  return context.routeWebSocket(/^wss:/, () => {})
}

// Routes public Nostr traffic in memory. Trystero and WebRTC still run in each tab.
export function fakeRelays(context: BrowserContext) {
  const subscriptions = new Map<WebSocketRoute, { id: string; topics: string[] }>()
  return context.routeWebSocket(/^wss:/, socket => {
    socket.onClose(() => subscriptions.delete(socket))
    socket.onMessage(message => {
      const [type, data, filter] = JSON.parse(String(message))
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
}

// Keeps WebRTC off public servers. Records window.iceUrls and window.rollbacks for tests to check.
export function spyOnWebRTC(context: BrowserContext) {
  return context.addInitScript(() => {
    window.rollbacks = 0
    window.RTCPeerConnection = class extends RTCPeerConnection {
      constructor(config?: RTCConfiguration) {
        super({ ...config, iceServers: [] })
        window.iceUrls = config!.iceServers!.flatMap(server => server.urls)
      }

      setLocalDescription(description?: RTCLocalSessionDescriptionInit) {
        // Safari can leave remote tracks muted after rolling back simultaneous media offers.
        if (description?.type === 'rollback') window.rollbacks++
        return super.setLocalDescription(description)
      }
    }
  })
}

// Simulates a phone with a lower-resolution rear camera using Chromium's real capture tracks.
// Set window.brokenCameras to 'rear' or 'all' to make them fail.
export function fakePhoneCameras(page: Page) {
  return page.addInitScript(() => {
    const devices = navigator.mediaDevices
    const capture = devices.getUserMedia.bind(devices)
    devices.enumerateDevices = async () => [{ kind: 'videoinput' }, { kind: 'videoinput' }] as MediaDeviceInfo[]
    devices.getUserMedia = async ({ audio, video } = {}) => {
      const { facingMode } = (video || {}) as { facingMode?: string | { exact: string } }
      const facing = typeof facingMode === 'object' ? facingMode.exact : facingMode
      const rear = facing === 'environment'
      if (video && (window.brokenCameras === 'all' || (rear && window.brokenCameras === 'rear'))) {
        throw new DOMException('Busy', 'NotReadableError')
      }
      const stream = await capture({ audio, video: video && { width: rear ? 320 : 640, height: rear ? 240 : 480 } })
      const [track] = stream.getVideoTracks()
      if (track) track.getSettings = () => ({ facingMode: facing })
      return stream
    }
  })
}
