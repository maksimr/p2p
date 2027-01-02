import { joinRoom } from 'trystero'
import { $ } from '../../lib/dom.js'
import { addTile, removeTile, setRearCamera, showStream, stopGrid, tileCount } from './grid.js'
import { setUpSettings } from './settings.js'

export function startCall(id) {
  const room = joinRoom({
    appId: 'maksimr/p2p',
    password: id,
    identity: 'none',
    // Public demo credentials published at https://turn.evan-brass.net/
    turnConfig: [{
      urls: [
        'turn:turn.evan-brass.net',
        'turn:turn.evan-brass.net:8743',
        'turn:turn.evan-brass.net?transport=tcp',
        'turns:turn.evan-brass.net:443?transport=tcp',
      ],
      username: 'user',
      credential: 'password',
    }],
  }, id)
  history.replaceState(null, '', '#' + id)
  $('footer').hidden = $('#help').hidden = true
  $('#count').hidden = false
  setUpSettings()
  const copy = $('#copy')
  copy.focus()

  const local = new MediaStream()
  const receivers = new Set()
  const notice = $('#notice')
  const controls = { audio: $('#audio'), video: $('#video') }
  const flip = $('#flip')
  const camera = { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }
  let guestNumber = 0
  let left = false

  let copyTimer
  function resetCopy() {
    clearTimeout(copyTimer)
    copy.classList.remove('copied')
    $('#copy span').textContent = $('#waiting').hidden ? 'Copy link' : 'Copy call link'
  }
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href)
      copy.classList.add('copied')
      $('#copy span').textContent = 'Link copied!'
      clearTimeout(copyTimer)
      copyTimer = setTimeout(resetCopy, 2000)
    } catch {
      notice.textContent = 'Copy the call link from your address bar.'
    }
  }

  let blocked = false
  function updateInvite() {
    const alone = tileCount() === 1
    $('#call').classList.toggle('alone', alone)
    $('#permissions').hidden = !alone || !blocked
    const waiting = $('#waiting')
    waiting.hidden = !alone || blocked
    const parent = waiting.hidden ? $('header') : waiting
    if (copy.parentElement !== parent) {
      parent.append(copy)
      copy.classList.toggle('primary', !waiting.hidden)
      resetCopy()
    }
  }

  function updateParticipants() {
    $('#count span').textContent = tileCount()
    updateInvite()
  }

  addTile('self', 'You')
  updateParticipants()
  room.onPeerJoin(async ({ peerId }) => {
    const { connection } = room.getPeers()[peerId]
    addTile(peerId, `Guest ${++guestNumber}`, connection)
    updateParticipants()

    // Let the data-channel answerer offer media first. Simultaneous offers can mute Safari tracks.
    if (connection.localDescription.type === 'answer') {
      await initialCapture
      if (left || connection.signalingState === 'closed') return
      // A guest without devices still needs an offer to receive the other person's video.
      if (!local.active) connection.addTransceiver('video', { direction: 'recvonly' })
      beginSharing()
    } else {
      connection.addEventListener('signalingstatechange', function onAnswer() {
        if (connection.signalingState !== 'stable') return
        connection.removeEventListener('signalingstatechange', onAnswer)
        beginSharing()
      })
    }

    function beginSharing() {
      receivers.add(peerId)
      if (local.active) share(peerId)
    }
  })
  room.onPeerStream((stream, { peerId, metadata }) => showStream(peerId, stream, metadata))
  room.onPeerLeave(({ peerId }) => {
    receivers.delete(peerId)
    removeTile(peerId)
    updateParticipants()
  })
  room.onError(({ code }) => {
    if (code === 'relay-failed') notice.textContent = 'Could not reach the public relays. Check your connection and reload.'
    if (code === 'peer-connect-failed') notice.textContent = 'Could not connect to a participant. Try another network.'
  })

  const trackFor = kind => local.getTracks().find(track => track.kind === kind)

  function share(target) {
    const metadata = {}
    const paused = []
    for (const [kind, button] of Object.entries(controls)) {
      const track = trackFor(kind)
      if (track?.enabled && track.muted) paused.push(button.getAttribute('aria-label'))
      metadata[kind] = !!track?.enabled && !track.muted
      button.setAttribute('aria-pressed', metadata[kind])
    }
    flip.disabled = controls.video.disabled || !metadata.video
    $('#interruption').textContent = paused.length
      ? `Capture paused. Another tab may be using your devices. Select ${paused.join(' and ')} to resume here.`
      : ''
    showStream('self', local, metadata)
    if (!receivers.size) return
    room.addStream(local, { target: target ?? [...receivers], metadata }).catch(() => {
      notice.textContent = 'Could not share your media. Leave and rejoin to retry.'
    })
  }

  async function switchCamera() {
    const next = camera.facingMode === 'environment' ? 'user' : 'environment'
    // Some phones can only open one camera at a time.
    trackFor('video').stop()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { ...camera, facingMode: { exact: next } } })
      camera.facingMode = next
      return stream
    } catch {
      if (left) return
      notice.textContent = 'Could not switch cameras.'
      return navigator.mediaDevices.getUserMedia({ video: camera })
    }
  }

  async function capture(constraints, switching = false) {
    for (const kind of Object.keys(constraints)) controls[kind].disabled = true
    if (constraints.video) flip.disabled = true
    notice.textContent = ''
    try {
      const stream = switching ? await switchCamera() : await navigator.mediaDevices.getUserMedia(constraints)
      if (left) return stream?.getTracks().forEach(track => track.stop())
      for (const track of stream.getTracks()) {
        const previous = trackFor(track.kind)
        if (previous) {
          local.removeTrack(previous)
          previous.stop()
          if (receivers.size) room.replaceTrack(previous, track, { target: [...receivers] }).catch(() => {
            notice.textContent = 'Could not share your media. Leave and rejoin to retry.'
          })
        }
        local.addTrack(track)
        if (track.kind === 'video') {
          camera.facingMode = track.getSettings().facingMode || camera.facingMode
          const rear = camera.facingMode === 'environment'
          setRearCamera(rear)
          flip.title = flip.ariaLabel = rear ? 'Switch to front camera' : 'Switch to back camera'
          navigator.mediaDevices.enumerateDevices().then(devices => {
            flip.hidden = devices.filter(device => device.kind === 'videoinput').length < 2
          }).catch(() => { flip.hidden = true })
        }
        track.onmute = track.onunmute = () => share()
        track.onended = () => {
          local.removeTrack(track)
          share()
        }
      }
      blocked = false
      share()
    } catch {
      if (switching) {
        local.removeTrack(trackFor('video'))
        share()
      }
      blocked = !local.active
      if (!blocked || tileCount() > 1) notice.textContent = 'Check your device permissions. Use the mic or camera button to try again.'
    } finally {
      updateInvite()
      for (const kind of Object.keys(constraints)) controls[kind].disabled = false
      if (constraints.video) flip.disabled = controls.video.getAttribute('aria-pressed') !== 'true'
    }
  }

  for (const [kind, button] of Object.entries(controls)) {
    button.onclick = () => {
      const track = trackFor(kind)
      if (!track || track.muted) return capture({ [kind]: kind === 'video' ? camera : true })
      track.enabled = !track.enabled
      share()
    }
  }
  flip.onclick = () => capture({ video: camera }, true)
  const initialCapture = capture({ audio: true, video: camera })

  function disconnect() {
    left = true
    stopGrid()
    local.getTracks().forEach(track => track.stop())
    return room.leave()
  }
  window.onpagehide = disconnect
  $('#leave').onclick = async () => {
    await disconnect()
    history.replaceState(null, '', location.pathname)
    location.reload()
  }
}
