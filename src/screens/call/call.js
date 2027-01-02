import { joinRoom } from 'trystero'
import { $ } from '../../lib/dom.js'
import { createMedia } from '../../lib/media.js'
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

  const receivers = new Set()
  const notice = $('#notice')
  const controls = { audio: $('#audio'), video: $('#video') }
  const flip = $('#flip')
  const media = createMedia({
    onChange: () => share(),
    onReplace(previous, track) {
      if (receivers.size) room.replaceTrack(previous, track, { target: [...receivers] }).catch(shareFailed)
    },
    onSwitchFailed() { notice.textContent = 'Could not switch cameras.' },
  })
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
      if (!media.stream.active) connection.addTransceiver('video', { direction: 'recvonly' })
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
      if (media.stream.active) share(peerId)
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

  function shareFailed() {
    notice.textContent = 'Could not share your media. Leave and rejoin to retry.'
  }

  function share(target) {
    const metadata = {}
    const paused = []
    for (const [kind, button] of Object.entries(controls)) {
      const state = media.stateOf(kind)
      if (state === 'paused') paused.push(button.getAttribute('aria-label'))
      metadata[kind] = state === 'on'
      button.setAttribute('aria-pressed', metadata[kind])
    }
    flip.disabled = controls.video.disabled || !metadata.video
    flip.title = flip.ariaLabel = media.isRear() ? 'Switch to front camera' : 'Switch to back camera'
    setRearCamera(media.isRear())
    $('#interruption').textContent = paused.length
      ? `Capture paused. Another tab may be using your devices. Select ${paused.join(' and ')} to resume here.`
      : ''
    showStream('self', media.stream, metadata)
    if (!receivers.size) return
    room.addStream(media.stream, { target: target ?? [...receivers], metadata }).catch(shareFailed)
  }

  async function capture(kinds, open = media.capture) {
    for (const kind of kinds) controls[kind].disabled = true
    if (kinds.includes('video')) flip.disabled = true
    notice.textContent = ''
    try {
      await open(kinds)
      if (left) return
      blocked = false
      if (kinds.includes('video')) media.canSwitchCamera().then(can => { flip.hidden = !can })
    } catch {
      blocked = !media.stream.active
      if (!blocked || tileCount() > 1) notice.textContent = 'Check your device permissions. Use the mic or camera button to try again.'
    } finally {
      updateInvite()
      for (const kind of kinds) controls[kind].disabled = false
      if (kinds.includes('video')) flip.disabled = controls.video.getAttribute('aria-pressed') !== 'true'
    }
  }

  for (const [kind, button] of Object.entries(controls)) {
    button.onclick = () => media.toggle(kind) || capture([kind])
  }
  flip.onclick = () => capture(['video'], media.switchCamera)
  const initialCapture = capture(['audio', 'video'])

  function disconnect() {
    left = true
    stopGrid()
    media.stop()
    return room.leave()
  }
  window.onpagehide = disconnect
  $('#leave').onclick = async () => {
    await disconnect()
    history.replaceState(null, '', location.pathname)
    location.reload()
  }
}
