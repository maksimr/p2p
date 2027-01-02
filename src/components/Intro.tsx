import type { ComponentChildren } from 'preact'
import { useRef } from 'preact/hooks'
import { HelpIcon, LockIcon } from '../assets/Icons.tsx'
import styles from '../assets/styles/Intro.module.css'
import twoDots from '../assets/TwoDots.svg'
import { Header } from './Header.tsx'
import { HelpDialog } from './HelpDialog.tsx'
import { ThemePicker } from './ThemePicker.tsx'

// The page around the home and join screens.
export function Intro({ children }: { children: ComponentChildren }) {
  const help = useRef<HTMLDialogElement>(null)
  return (
    <>
      <Header>
        <button class={styles.help} aria-label="How it works" aria-haspopup="dialog" onClick={() => help.current!.showModal()}>
          <HelpIcon />
          <span>How it works</span>
        </button>
        <ThemePicker iconOnly />
      </Header>
      <main class={styles.intro}>{children}</main>
      <footer class={styles.footer}><LockIcon /> End-to-end encrypted</footer>
      <HelpDialog dialogRef={help} />
    </>
  )
}

export const Dots = () => <img class={styles.dots} src={twoDots} width="152" height="102" alt="" />
