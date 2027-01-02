import { useRef } from 'preact/hooks'
import { ArrowIcon, CameraIcon, LinkIcon } from '../assets/Icons.tsx'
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
    <Intro id="home">
      <Dots />
      <h1>Video calls, <span>peer to peer.</span></h1>
      <p class="lead">No accounts. No downloads.</p>
      <div class="actions">
        <button class="primary" onClick={() => start()}><CameraIcon /> Start a call</button>
        <form id="paste" class="row" onSubmit={join}>
          <LinkIcon />
          <input id="invite" ref={invite} aria-label="Call link" placeholder="Paste a call link" type="url" required autocomplete="off" spellcheck={false} />
          <button>Join <ArrowIcon /></button>
        </form>
        <p class="message" role="alert">{error}</p>
      </div>
    </Intro>
  )
}
