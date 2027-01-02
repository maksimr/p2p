import { render } from 'preact'
import { useState } from 'preact/hooks'
import { roomId } from './lib/invite.js'
import { Call } from './screens/call/call.jsx'
import { startSession } from './screens/call/session.js'
import { Home } from './screens/home/home.jsx'
import { Join } from './screens/join/join.jsx'

function App() {
  const [call, setCall] = useState(null)
  const [error, setError] = useState('')

  // Starts a new call when there is no room ID.
  function start(id) {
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
