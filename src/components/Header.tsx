import type { ComponentChildren } from 'preact'
import styles from './Header.module.css'

export function Header({ children }: { children: ComponentChildren }) {
  return (
    <header class={styles.header}>
      <div class={styles.logo}>p2p</div>
      {children}
    </header>
  )
}
