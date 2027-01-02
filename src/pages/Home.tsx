import { useRef } from 'preact/hooks'
import { ArrowIcon, CameraIcon, LinkIcon } from '../assets/Icons.tsx'
import styles from '../assets/styles/Home.module.css'
import intro from '../assets/styles/Intro.module.css'
import shared from '../assets/styles/Shared.module.css'
import { Dots, Intro } from '../components/Intro.tsx'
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
        <button class={shared.primary} onClick={() => start()}><CameraIcon /> Start a call</button>
        <form class={styles.paste} onSubmit={join}>
          <LinkIcon />
          <input ref={invite} aria-label="Call link" placeholder="Paste a call link" type="url" required autocomplete="off" spellcheck={false} />
          <button>Join <ArrowIcon /></button>
        </form>
        <p class={shared.message} role="alert">{error}</p>
      </div>
    </Intro>
  )
}
