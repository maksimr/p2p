import { useRef } from 'preact/hooks'
import { Icon } from '../components/Icon/Icon.tsx'
import { IconName } from '../components/Icon/Icon.const.ts'
import styles from './Home.module.css'
import intro from '../components/Intro/Intro.module.css'
import shared from '../assets/styles/Shared.module.css'
import { Dots } from '../components/Dots/Dots.tsx'
import { Intro } from '../components/Intro/Intro.tsx'
import { roomIdFromLink } from '../utils/invite.ts'

type Props = {
  start: (id?: string) => void
  error: string
  setError: (error: string) => void
}

export function Home({ start, error, setError }: Props) {
  const invite = useRef<HTMLInputElement>(null)

  function join(event: Event) {
    event.preventDefault()
    const id = roomIdFromLink(invite.current!.value, location)
    if (id) start(id)
    else setError('Paste a complete call link from this site.')
  }

  return (
    <Intro>
      <Dots />
      <h1 class={styles.title}>Video calls, <span>peer to peer.</span></h1>
      <p class={intro.lead}>No accounts. No downloads.</p>
      <div class={intro.actions}>
        <button class={shared.primary} onClick={() => start()}><Icon name={IconName.Camera} /> Start a call</button>
        <form class={styles.paste} onSubmit={join}>
          <Icon name={IconName.Link} />
          <input ref={invite} aria-label="Call link" placeholder="Paste a call link" type="url" required autocomplete="off" spellcheck={false} />
          <button>Join <Icon name={IconName.Arrow} /></button>
        </form>
        <p class={shared.message} role="alert">{error}</p>
      </div>
    </Intro>
  )
}
