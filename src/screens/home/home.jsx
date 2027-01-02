import { ArrowIcon, CameraIcon, LinkIcon } from '../../components/icons.jsx'
import { Dots, Intro } from '../../components/intro.jsx'
import { roomIdFromLink } from '../../lib/invite.js'

export function Home({ start, error, setError }) {
  function join(event) {
    event.preventDefault()
    const id = roomIdFromLink(event.target.elements.invite.value, location)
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
          <input id="invite" aria-label="Call link" placeholder="Paste a call link" type="url" required autocomplete="off" spellcheck={false} />
          <button>Join <ArrowIcon /></button>
        </form>
        <p class="message" role="alert">{error}</p>
      </div>
    </Intro>
  )
}
