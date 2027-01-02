import { CameraIcon, LinkIcon } from '../../components/icons.jsx'
import { Dots, Intro } from '../../components/intro.jsx'

export function Join({ id, start, error }) {
  if (!id) {
    return (
      <Intro id="join">
        <LinkIcon off class="round-icon" />
        <h1>Incomplete link</h1>
        <p class="lead">Ask the host to send the full call link.<br />Then open it in your browser.</p>
        <div class="actions"><a class="primary" href="./">Back to home</a></div>
      </Intro>
    )
  }
  return (
    <Intro id="join">
      <Dots />
      <h1>Ready to join?</h1>
      <p class="lead">Only join if you trust the sender.<br />Allow camera and mic access if asked.</p>
      <div class="actions">
        <button class="primary" onClick={() => start(id)}><CameraIcon /> Join call</button>
        <a class="back" href="./">Back to home</a>
        <p class="message" role="alert">{error}</p>
      </div>
    </Intro>
  )
}
