import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { CameraIcon } from '../assets/Icons.tsx'
import styles from '../assets/styles/Grid.module.css'
import shared from '../assets/styles/Shared.module.css'
import { useSpeaker } from '../hooks/useSpeaker.ts'
import type { Person } from '../services/session.ts'
import { readRoute, type Route } from '../utils/connection.ts'
import type { CallSettings } from './Settings.tsx'

export function Grid({ people, rear, settings }: { people: Person[]; rear: boolean; settings: CallSettings }) {
  const guests = people.slice(1)
  let layout = guests.length ? settings.layout : 'auto'
  if (layout === 'auto' && guests.length > 1) layout = 'sidebar'
  const speaker = useSpeaker(guests, layout === 'spotlight' || layout === 'sidebar')

  return (
    <div
      class={`${styles.grid} ${rear ? styles.rear : ''} ${guests.length ? '' : styles.alone}`}
      data-layout={layout}
      style={{ '--columns': Math.ceil(Math.sqrt(people.length)), '--guests': guests.length }}
    >
      {people.map(person => <Tile key={person.id} person={person} speaking={person.id === speaker} settings={settings} />)}
    </div>
  )
}

function Tile({ person, speaking, settings }: { person: Person; speaking: boolean; settings: CallSettings }) {
  const { label, connection, stream, audio, video } = person
  const player = useRef<HTMLVideoElement>(null)
  const [needsPlay, setNeedsPlay] = useState(false)

  useLayoutEffect(() => {
    if (!stream) return
    const element = player.current!
    if (element.srcObject !== stream) element.srcObject = stream
    if (stream.active && element.paused) element.play().catch(() => setNeedsPlay(true))
  }, [person])

  return (
    <figure class={`${styles.tile} ${speaking ? styles.speaker : ''}`}>
      {!video && <CameraIcon off class={`${shared.roundIcon} ${styles.off}`} label="Video off" />}
      <video autoplay playsInline muted={!connection} hidden={!video} aria-label={label} ref={player} onPlaying={() => setNeedsPlay(false)} />
      {needsPlay && <button class={shared.primary} onClick={() => player.current!.play()}>Play video and audio</button>}
      {settings.connections && connection && <ConnectionBadge connection={connection} />}
      {settings.names && <figcaption class={styles.name}>{stream && !audio ? `${label} · Muted` : label}</figcaption>}
    </figure>
  )
}

function ConnectionBadge({ connection }: { connection: RTCPeerConnection }) {
  const [{ route, rtt }, setRoute] = useState<Route>({ route: 'Connecting…' })

  useEffect(() => {
    const read = () => readRoute(connection).then(setRoute)
    read()
    const timer = setInterval(read, 3000)
    return () => clearInterval(timer)
  }, [connection])

  return (
    <span class={styles.connection} data-route={route} title="Connection type and round-trip time">
      {rtt === undefined ? route : `${route} · ${Math.round(rtt * 1000)} ms`}
    </span>
  )
}
