import arrow from './assets/Arrow.svg?raw'
import camera from './assets/Camera.svg?raw'
import check from './assets/Check.svg?raw'
import flip from './assets/Flip.svg?raw'
import help from './assets/Help.svg?raw'
import leave from './assets/Leave.svg?raw'
import link from './assets/Link.svg?raw'
import lock from './assets/Lock.svg?raw'
import microphone from './assets/Microphone.svg?raw'
import more from './assets/More.svg?raw'
import theme from './assets/Theme.svg?raw'

export const IconName = {
  Arrow: 'arrow',
  Camera: 'camera',
  Check: 'check',
  Flip: 'flip',
  Help: 'help',
  Leave: 'leave',
  Link: 'link',
  Lock: 'lock',
  Microphone: 'microphone',
  More: 'more',
  Theme: 'theme',
} as const

export type IconName = typeof IconName[keyof typeof IconName]

export const icons: Record<IconName, string> = { arrow, camera, check, flip, help, leave, link, lock, microphone, more, theme }
