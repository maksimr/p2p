import { $ } from '../../lib/dom.js'

export function openJoin(id, start) {
  $('#ready').hidden = !id
  $('#incomplete').hidden = !!id
  $('#accept').onclick = () => start(id)
}
