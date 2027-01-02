import { useRef } from 'preact/hooks'
import { HelpDialog } from './help-dialog.jsx'
import { HelpIcon, LockIcon } from './icons.jsx'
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

// Vite does not rewrite paths in JSX, so this one is relative to the page.
export const Dots = () => <img class="dots" src="./two-dots.svg" width="152" height="102" alt="" />
