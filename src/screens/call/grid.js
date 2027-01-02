import { readRoute } from '../../lib/connection.js'
import { $ } from '../../lib/dom.js'

const grid = $('#grid')
const tiles = new Map()
let chosenLayout = 'auto'
let showConnections = false
let stopped = false
let speakerTimer
let statsTimer

export const tileCount = () => tiles.size

export function addTile(id, label, connection) {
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
  if (connection) updateBadge(connection, badge)
  updateLayout()
}

export function removeTile(id) {
  tiles.get(id)?.tile.remove()
  tiles.delete(id)
  updateLayout()
}

export function showStream(id, stream, state) {
  tiles.get(id)?.show(stream, state)
}

export function setLayout(layout) {
  chosenLayout = layout
  updateLayout()
}

export function setNames(visible) {
  grid.classList.toggle('show-names', visible)
}

// Mirrors your own video unless it comes from the rear camera.
export function setRearCamera(rear) {
  grid.classList.toggle('rear', rear)
}

export function setConnections(visible) {
  showConnections = visible
  clearInterval(statsTimer)
  updateBadges()
  if (visible) statsTimer = setInterval(updateBadges, 3000)
}

export function stopGrid() {
  stopped = true
  clearInterval(statsTimer)
  clearInterval(speakerTimer)
}

function updateLayout() {
  clearInterval(speakerTimer)
  const guests = [...tiles.values()].filter(({ connection }) => connection)
  let layout = chosenLayout
  if (!guests.length) layout = 'auto'
  if (layout === 'auto' && guests.length > 1) layout = 'sidebar'
  grid.dataset.layout = layout
  grid.style.setProperty('--columns', Math.ceil(Math.sqrt(tiles.size)))
  grid.style.setProperty('--guests', guests.length)
  if (stopped || !guests.length || (layout !== 'spotlight' && layout !== 'sidebar')) return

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

function updateBadges() {
  for (const { connection, badge } of tiles.values()) {
    if (connection) updateBadge(connection, badge)
  }
}

async function updateBadge(connection, badge) {
  badge.hidden = !showConnections
  if (badge.hidden) return
  const { route, rtt } = await readRoute(connection)
  badge.dataset.route = route
  badge.textContent = Number.isFinite(rtt) ? `${route} · ${Math.round(rtt * 1000)} ms` : route
}
