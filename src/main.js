import { joinRoom } from 'trystero'

const $ = selector => document.querySelector(selector)
function roomId(hash) {
  return /^#[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(hash) ? hash.slice(1) : null
}

const invited = roomId(location.hash)

$('#help').onclick = () => $('#help-dialog').showModal()
$('#open-settings').onclick = () => $('#settings').showModal()

const colorScheme = $('meta[name=color-scheme]')
$('#theme').value = colorScheme.content
$('#theme').onchange = event => {
  colorScheme.content = event.target.value
  localStorage.setItem('p2p-theme', event.target.value)
}

if (location.hash) {
  $('#join').hidden = true
  $('#back').hidden = false
  if (invited) {
    $('h1').textContent = 'Ready to join?'
    $('#intro').innerText = 'Only join if you trust the sender.\nAllow camera and mic access if asked.'
    $('#start span').textContent = 'Join call'
  } else {
    $('#start').hidden = true
    $('h1').textContent = 'Incomplete link'
    $('#intro').innerText = 'Ask the host to send the full call link.\nThen open it in your browser.'
  }
}

$('#start').onclick = () => startCall(invited)
$('#join').onsubmit = event => {
  event.preventDefault()
  const url = new URL($('#invite').value)
  const id = roomId(url.hash)
  if (!id || url.origin !== location.origin || url.pathname !== location.pathname) {
    $('#error').textContent = 'Paste a complete call link from this site.'
    return
  }
  startCall(id)
}

function startCall(id) {
  if (!window.isSecureContext || !navigator.mediaDevices || !window.RTCPeerConnection) {
    $('#error').textContent = 'Use a browser with WebRTC over HTTPS or localhost.'
    return
  }

  id ??= crypto.randomUUID()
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
  $('#home').hidden = $('footer').hidden = $('#help').hidden = true
  $('#call').hidden = $('#count').hidden = false
  $('#settings .primary').before($('#theme').parentElement)
  const copy = $('#copy')
  copy.focus()

  const local = new MediaStream()
  const tiles = new Map()
  const receivers = new Set()
  const notice = $('#notice')
  const controls = { audio: $('#audio'), video: $('#video') }
  const flip = $('#flip')
  const camera = { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }
  let guestNumber = 0
  let left = false

  const grid = $('#grid')
  let speakerTimer
  $('#layout').onchange = updateLayout

  function updateLayout() {
    clearInterval(speakerTimer)
    const guests = [...tiles.values()].filter(({ connection }) => connection)
    let layout = $('#layout input:checked').value
    if (!guests.length) layout = 'auto'
    if (layout === 'auto' && guests.length > 1) layout = 'sidebar'
    grid.dataset.layout = layout
    grid.style.setProperty('--columns', Math.ceil(Math.sqrt(tiles.size)))
    grid.style.setProperty('--guests', guests.length)
    if (left || !guests.length || (layout !== 'spotlight' && layout !== 'sidebar')) return

    function followSpeaker() {
      const current = grid.querySelector('.speaker')
      let speaker = current ?? guests[0].tile
      let loudest = 0.02 // Keep the last speaker during pauses and background noise.
      for (const { tile, connection } of guests) {
        const audio = connection.getReceivers().find(r => r.track.kind === 'audio')
        const level = audio?.getSynchronizationSources?.()[0]?.audioLevel
        if (level > loudest) {
          speaker = tile
          loudest = level
        }
      }
      if (speaker === current) return
      current?.classList.remove('speaker')
      speaker.classList.add('speaker')
    }

    followSpeaker()
    if (guests.length > 1) speakerTimer = setInterval(followSpeaker, 1200)
  }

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
    const alone = tiles.size === 1
    $('#call').classList.toggle('alone', alone)
    $('#permissions').hidden = !alone || !blocked
    const waiting = $('#waiting')
    waiting.hidden = !alone || blocked
    const parent = waiting.hidden ? $('header') : waiting
    if (copy.parentElement !== parent) {
      parent.append(copy)
      resetCopy()
    }
  }

  function updateParticipants() {
    updateLayout()
    $('#count span').textContent = tiles.size
    updateInvite()
  }

  const indicators = $('#show-connections')
  let statsTimer
  $('#show-names').onchange = event => grid.classList.toggle('show-names', event.target.checked)
  indicators.onchange = () => {
    clearInterval(statsTimer)
    updateBadges()
    if (indicators.checked) statsTimer = setInterval(updateBadges, 3000)
  }

  function updateBadges() {
    for (const { connection, badge } of tiles.values()) {
      if (connection) updateConnection(connection, badge)
    }
  }

  async function updateConnection(connection, badge) {
    badge.hidden = !indicators.checked
    if (badge.hidden) return
    const stats = await connection.getStats().catch(() => new Map())
    const reports = [...stats.values()]
    const transport = reports.find(s => s.type === 'transport' && s.selectedCandidatePairId)
    const pair = stats.get(transport?.selectedCandidatePairId)
      ?? reports.find(s => s.type === 'candidate-pair' && s.selected) // Firefox
    const localType = stats.get(pair?.localCandidateId)?.candidateType
    const remoteType = stats.get(pair?.remoteCandidateId)?.candidateType

    let route = 'Unknown'
    if (connection.connectionState !== 'connected') route = 'Connecting…'
    else if (localType === 'relay' || remoteType === 'relay') route = 'TURN'
    else if (localType && remoteType) route = 'Direct'

    badge.dataset.route = route
    const rtt = pair?.currentRoundTripTime
    badge.textContent = Number.isFinite(rtt) && connection.connectionState === 'connected'
      ? `${route} · ${Math.round(rtt * 1000)} ms`
      : route
  }

  function addTile(id, label, connection) {
    // iOS 27 never paints streams in a <video> made by template cloneNode(): https://webkit.org/b/323213
    const tile = document.importNode($('#tile').content.firstElementChild, true)
    const video = tile.querySelector('video')
    const play = tile.querySelector('button')
    const caption = tile.querySelector('figcaption')
    video.setAttribute('aria-label', label)
    video.muted = id === 'self'
    video.hidden = true
    caption.textContent = label
    play.onclick = () => video.play()
    video.onplaying = () => { play.hidden = true }

    function show(stream, state) {
      caption.textContent = state?.audio ? label : `${label} · Muted`
      video.hidden = !state?.video
      if (video.srcObject !== stream) video.srcObject = stream
      if (stream.active && video.paused) video.play().catch(() => { play.hidden = false })
    }
    const badge = tile.querySelector('.connection')
    tiles.set(id, { tile, show, connection, badge })
    grid.append(tile)
    if (connection) updateConnection(connection, badge)
    updateParticipants()
  }

  addTile('self', 'You')
  room.onPeerJoin(async ({ peerId }) => {
    const { connection } = room.getPeers()[peerId]
    addTile(peerId, `Guest ${++guestNumber}`, connection)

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
  room.onPeerStream((stream, { peerId, metadata }) => tiles.get(peerId)?.show(stream, metadata))
  room.onPeerLeave(({ peerId }) => {
    receivers.delete(peerId)
    tiles.get(peerId)?.tile.remove()
    tiles.delete(peerId)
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
    tiles.get('self').show(local, metadata)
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
          grid.classList.toggle('rear', rear)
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
      if (!blocked || tiles.size > 1) notice.textContent = 'Check your device permissions. Use the mic or camera button to try again.'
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
    clearInterval(statsTimer)
    clearInterval(speakerTimer)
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

window.onhashchange = () => location.reload()
window.onpageshow = event => {
  if (event.persisted && !$('#call').hidden) location.reload()
}