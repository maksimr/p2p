import { render } from 'preact'
import { useState } from 'preact/hooks'
import { Call } from './pages/Call.tsx'
import { Home } from './pages/Home.tsx'
import { Join } from './pages/Join.tsx'
import { startSession, type CallSession } from './services/session.ts'
import { roomId } from './utils/invite.ts'

function App() {
  const [call, setCall] = useState<CallSession | null>(null)
  const [error, setError] = useState('')

  // Starts a new call when there is no room ID.
  function start(id?: string) {
    if (!window.isSecureContext || !navigator.mediaDevices || !window.RTCPeerConnection) {
      setError('Use a browser with WebRTC over HTTPS or localhost.')
      return
    }
    startSession(id ?? crypto.randomUUID(), setCall)
  }

  if (call) return <Call call={call} />
  if (location.hash) return <Join id={roomId(location.hash)} start={start} error={error} />
  return <Home start={start} error={error} setError={setError} />
}

render(<App />, document.body)

window.onhashchange = () => location.reload()
window.onpageshow = event => {
  if (event.persisted && document.querySelector('#call')) location.reload()
}
