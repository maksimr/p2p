// Owns the local camera and microphone. A kind is 'audio' or 'video'.
export function createMedia({ onChange, onReplace, onSwitchFailed }) {
  const stream = new MediaStream()
  const camera = { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }
  let stopped = false

  const open = constraints => navigator.mediaDevices.getUserMedia(constraints)
  const trackFor = kind => stream.getTracks().find(track => track.kind === kind)
  const isRear = () => camera.facingMode === 'environment'

  // Paused means the browser interrupted the capture, for example for another tab.
  function stateOf(kind) {
    const track = trackFor(kind)
    if (!track?.enabled) return 'off'
    return track.muted ? 'paused' : 'on'
  }

  // Returns false when there is no working track to toggle and the device needs capturing.
  function toggle(kind) {
    const track = trackFor(kind)
    if (!track || track.muted) return false
    track.enabled = !track.enabled
    onChange()
    return true
  }

  function use(opened) {
    if (stopped) return opened?.getTracks().forEach(track => track.stop())
    for (const track of opened.getTracks()) {
      const previous = trackFor(track.kind)
      if (previous) {
        stream.removeTrack(previous)
        previous.stop()
        onReplace(previous, track)
      }
      stream.addTrack(track)
      if (track.kind === 'video') camera.facingMode = track.getSettings().facingMode || camera.facingMode
      track.onmute = track.onunmute = () => onChange()
      track.onended = () => {
        stream.removeTrack(track)
        onChange()
      }
    }
    onChange()
  }

  async function capture(kinds) {
    use(await open({ audio: kinds.includes('audio'), video: kinds.includes('video') && camera }))
  }

  async function openOtherCamera() {
    const next = isRear() ? 'user' : 'environment'
    // Some phones can only open one camera at a time.
    trackFor('video').stop()
    try {
      const opened = await open({ video: { ...camera, facingMode: { exact: next } } })
      camera.facingMode = next
      return opened
    } catch {
      if (stopped) return
      onSwitchFailed()
      return open({ video: camera })
    }
  }

  async function switchCamera() {
    try {
      use(await openOtherCamera())
    } catch (error) {
      stream.removeTrack(trackFor('video'))
      onChange()
      throw error
    }
  }

  async function canSwitchCamera() {
    const devices = await navigator.mediaDevices.enumerateDevices().catch(() => [])
    return devices.filter(device => device.kind === 'videoinput').length > 1
  }

  function stop() {
    stopped = true
    stream.getTracks().forEach(track => track.stop())
  }

  return { stream, stateOf, isRear, toggle, capture, switchCamera, canSwitchCamera, stop }
}
