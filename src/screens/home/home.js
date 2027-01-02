import { $ } from '../../lib/dom.js'
import { roomIdFromLink } from '../../lib/invite.js'

export function openHome(start) {
  $('#start').onclick = () => start()
  $('#paste').onsubmit = event => {
    event.preventDefault()
    const id = roomIdFromLink($('#invite').value, location)
    if (id) start(id)
    else $('#home .message').textContent = 'Paste a complete call link from this site.'
  }
}
