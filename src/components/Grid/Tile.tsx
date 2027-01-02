import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { Icon } from '../Icon/Icon.tsx'
import { IconName } from '../Icon/Icon.const.ts'
import styles from './Grid.module.css'
import shared from '../../assets/styles/Shared.module.css'
import type { Person } from '../../services/session.ts'
import { ConnectionBadge } from './ConnectionBadge.tsx'
import type { CallSettings } from '../Settings/Settings.tsx'

export function Tile({ person, speaking, settings }: { person: Person; speaking: boolean; settings: CallSettings }) {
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
      {!video && <Icon name={IconName.Camera} off class={`${shared.roundIcon} ${styles.off}`} label="Video off" />}
      <video autoplay playsInline muted={!connection} hidden={!video} aria-label={label} ref={player} onPlaying={() => setNeedsPlay(false)} />
      {needsPlay && <button class={shared.primary} onClick={() => player.current!.play()}>Play video and audio</button>}
      {settings.connections && connection && <ConnectionBadge connection={connection} />}
      {settings.names && <figcaption class={styles.name}>{stream && !audio ? `${label} · Muted` : label}</figcaption>}
    </figure>
  )
}
