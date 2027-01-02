import type { ComponentChildren } from 'preact'
import { useRef } from 'preact/hooks'
import { Icon } from './Icon.tsx'
import { IconName } from './Icon.const.ts'
import styles from './Intro.module.css'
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
          <Icon name={IconName.Help} />
          <span>How it works</span>
        </button>
        <ThemePicker iconOnly />
      </Header>
      <main class={styles.intro}>{children}</main>
      <footer class={styles.footer}><Icon name={IconName.Lock} /> End-to-end encrypted</footer>
      <HelpDialog dialogRef={help} />
    </>
  )
}
