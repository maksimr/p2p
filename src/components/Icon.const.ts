import arrow from '../assets/icons/Arrow.svg?raw'
import camera from '../assets/icons/Camera.svg?raw'
import check from '../assets/icons/Check.svg?raw'
import flip from '../assets/icons/Flip.svg?raw'
import help from '../assets/icons/Help.svg?raw'
import leave from '../assets/icons/Leave.svg?raw'
import link from '../assets/icons/Link.svg?raw'
import lock from '../assets/icons/Lock.svg?raw'
import microphone from '../assets/icons/Microphone.svg?raw'
import more from '../assets/icons/More.svg?raw'
import theme from '../assets/icons/Theme.svg?raw'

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
