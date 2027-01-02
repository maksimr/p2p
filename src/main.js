import './components/help-dialog.js'
import './components/theme-picker.js'
import { $ } from './lib/dom.js'
import { roomId } from './lib/invite.js'
import { startCall } from './screens/call/call.js'
import { openHome } from './screens/home/home.js'
import { openJoin } from './screens/join/join.js'

function show(screen) {
  for (const main of document.querySelectorAll('main')) main.hidden = main.id !== screen
}

// Starts a new call when there is no room ID.
function start(id) {
  if (!window.isSecureContext || !navigator.mediaDevices || !window.RTCPeerConnection) {
    $('main:not([hidden]) .message').textContent = 'Use a browser with WebRTC over HTTPS or localhost.'
    return
  }
  show('call')
  startCall(id ?? crypto.randomUUID())
}

if (location.hash) {
  show('join')
  openJoin(roomId(location.hash), start)
} else {
  openHome(start)
}

window.onhashchange = () => location.reload()
window.onpageshow = event => {
  if (event.persisted && !$('#call').hidden) location.reload()
}
