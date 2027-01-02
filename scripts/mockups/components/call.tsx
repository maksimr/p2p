import { render } from 'preact'
import { Call } from '../../../src/pages/Call.tsx'
import type { CallSession } from '../../../src/services/session.ts'

const people = ['You', 'Guest 1', 'Guest 2'].map(label => ({ id: label, label, video: true, audio: true }))
const call: CallSession = {
  people: people.slice(0, 1),
  audio: 'on',
  video: 'on',
  capturing: [],
  rear: false,
  canSwitchCamera: false,
  blocked: false,
  notice: '',
  toggle: () => {},
  switchCamera: () => {},
  showNotice: () => {},
  leave: () => {},
}

// The call opens with the local participant before the guests join.
render(<Call call={call} />, document.body)
render(<Call call={{ ...call, people }} />, document.body)

const portraits = ['../assets/you.png', '../assets/guest-1.png', '../assets/guest-2.png']
document.querySelectorAll('video').forEach((video, index) => {
  video.poster = portraits[index]
})
