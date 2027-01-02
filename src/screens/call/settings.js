import { themePicker } from '../../components/theme-picker.js'
import { $ } from '../../lib/dom.js'
import { setConnections, setLayout, setNames } from './grid.js'

export function setUpSettings() {
  $('#settings .primary').before(themePicker)
  $('#open-settings').onclick = () => $('#settings').showModal()
  $('#layout').onchange = event => setLayout(event.target.value)
  $('#show-names').onchange = event => setNames(event.target.checked)
  $('#show-connections').onchange = event => setConnections(event.target.checked)
}
