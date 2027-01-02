import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { CameraIcon } from '../../components/icons.jsx'
import { readRoute } from '../../lib/connection.js'

export function Grid({ people, rear, settings }) {
  const guests = people.slice(1)
  let layout = guests.length ? settings.layout : 'auto'
  if (layout === 'auto' && guests.length > 1) layout = 'sidebar'
  const speaker = useSpeaker(guests, layout === 'spotlight' || layout === 'sidebar')

  return (
    <div
      id="grid"
      class={rear ? 'rear' : ''}
      data-layout={layout}
      style={{ '--columns': Math.ceil(Math.sqrt(people.length)), '--guests': guests.length }}
    >
      {people.map(person => <Tile key={person.id} person={person} speaking={person.id === speaker} settings={settings} />)}
    </div>
  )
}

// Returns the ID of the loudest guest, or the first guest until somebody speaks.
function useSpeaker(guests, active) {
  const [speaker, setSpeaker] = useState(null)

  useEffect(() => {
    if (!active || guests.length < 2) return
    function follow() {
      let next
      let loudest = 0.02 // Keep the last speaker during pauses and background noise.
      for (const { id, connection } of guests) {
        const audio = connection.getReceivers().find(r => r.track.kind === 'audio')
        const level = audio?.getSynchronizationSources?.()[0]?.audioLevel
        if (level > loudest) {
          next = id
          loudest = level
        }
      }
      if (next) setSpeaker(next)
    }
    follow()
    const timer = setInterval(follow, 1200)
    return () => clearInterval(timer)
  }, [active, guests.map(guest => guest.id).join()])

  return guests.some(guest => guest.id === speaker) ? speaker : guests[0]?.id
}

function Tile({ person, speaking, settings }) {
  const { label, connection, stream, audio, video } = person
  const player = useRef()
  const [needsPlay, setNeedsPlay] = useState(false)

  useLayoutEffect(() => {
    if (!stream) return
    if (player.current.srcObject !== stream) player.current.srcObject = stream
    if (stream.active && player.current.paused) player.current.play().catch(() => setNeedsPlay(true))
  }, [person])

  return (
    <figure class={speaking ? 'speaker' : ''}>
      {!video && <CameraIcon off class="off round-icon" label="Video off" />}
      <video autoplay playsInline muted={!connection} hidden={!video} aria-label={label} ref={player} onPlaying={() => setNeedsPlay(false)} />
      {needsPlay && <button class="primary" onClick={() => player.current.play()}>Play video and audio</button>}
      {settings.connections && connection && <ConnectionBadge connection={connection} />}
      {settings.names && <figcaption>{stream && !audio ? `${label} · Muted` : label}</figcaption>}
    </figure>
  )
}

function ConnectionBadge({ connection }) {
  const [{ route, rtt }, setRoute] = useState({ route: 'Connecting…' })

  useEffect(() => {
    const read = () => readRoute(connection).then(setRoute)
    read()
    const timer = setInterval(read, 3000)
    return () => clearInterval(timer)
  }, [connection])

  return (
    <span class="connection row" data-route={route} title="Connection type and round-trip time">
      {Number.isFinite(rtt) ? `${route} · ${Math.round(rtt * 1000)} ms` : route}
    </span>
  )
}
