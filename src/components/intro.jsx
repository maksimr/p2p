import { useRef } from 'preact/hooks'
import { HelpIcon, LockIcon } from '../assets/icons.jsx'
import twoDots from '../assets/two-dots.svg'
import { HelpDialog } from './help-dialog.jsx'
import { ThemePicker } from './theme-picker.jsx'

// The page around the home and join screens.
export function Intro({ id, children }) {
  const help = useRef()
  return (
    <>
      <header>
        <div class="logo">p2p</div>
        <button id="help" aria-label="How it works" aria-haspopup="dialog" onClick={() => help.current.showModal()}>
          <HelpIcon />
          <span>How it works</span>
        </button>
        <ThemePicker />
      </header>
      <main id={id} class="intro">{children}</main>
      <footer class="row"><LockIcon /> End-to-end encrypted</footer>
      <HelpDialog dialogRef={help} />
    </>
  )
}

export const Dots = () => <img class="dots" src={twoDots} width="152" height="102" alt="" />
