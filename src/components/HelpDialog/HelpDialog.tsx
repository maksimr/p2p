import type { RefObject } from 'preact'
import { Icon } from '../Icon/Icon.tsx'
import { IconName } from '../Icon/Icon.const.ts'
import styles from './HelpDialog.module.css'
import shared from '../../assets/styles/Shared.module.css'

export function HelpDialog({ dialogRef }: { dialogRef: RefObject<HTMLDialogElement | null> }) {
  return (
    <dialog class={styles.help} aria-labelledby="about" ref={dialogRef}>
      <h2 id="about">How it works</h2>
      <section>
        <Icon name={IconName.Link} />
        <h3>Share your link privately</h3>
        <p>Start a call and copy the link. Anyone with it can join, so send it only to people you trust.</p>
      </section>
      <section>
        <Icon name={IconName.Camera} />
        <h3>Choose what to share</h3>
        <p>Your camera and mic can start when you join. Turn either off at any time.</p>
      </section>
      <section>
        <Icon name={IconName.Lock} />
        <h3>Encrypted calls</h3>
        <p>Calls connect directly when possible. A relay may forward the call but can’t hear or see it. Participants and the relay can see your IP address.</p>
      </section>
      <a href="https://github.com/maksimr/p2p">GitHub ↗</a>
      <form method="dialog"><button class={shared.primary} autofocus>Got it</button></form>
    </dialog>
  )
}
