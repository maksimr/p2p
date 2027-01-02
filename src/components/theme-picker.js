import { $ } from '../lib/dom.js'

const colorScheme = $('meta[name=color-scheme]')
const select = $('#theme')

select.value = colorScheme.content
select.onchange = () => {
  colorScheme.content = select.value
  localStorage.setItem('p2p-theme', select.value) // index.html reads this before first paint.
}

export const themePicker = select.parentElement
