import { Icon } from '../components/Icon/Icon.tsx'
import { IconName } from '../components/Icon/Icon.const.ts'
import intro from '../components/Intro/Intro.module.css'
import styles from './Join.module.css'
import shared from '../assets/styles/Shared.module.css'
import { Dots } from '../components/Dots/Dots.tsx'
import { Intro } from '../components/Intro/Intro.tsx'

type Props = {
  id: string | null
  start: (id: string) => void
  error: string
}

export function Join({ id, start, error }: Props) {
  if (!id) {
    return (
      <Intro>
        <Icon name={IconName.Link} off class={shared.roundIcon} />
        <h1>Incomplete link</h1>
        <p class={intro.lead}>Ask the host to send the full call link.<br />Then open it in your browser.</p>
        <div class={intro.actions}><a class={shared.primary} href="./">Back to home</a></div>
      </Intro>
    )
  }
  return (
    <Intro>
      <Dots />
      <h1>Ready to join?</h1>
      <p class={intro.lead}>Only join if you trust the sender.<br />Allow camera and mic access if asked.</p>
      <div class={intro.actions}>
        <button class={shared.primary} onClick={() => start(id)}><Icon name={IconName.Camera} /> Join call</button>
        <a class={styles.back} href="./">Back to home</a>
        <p class={shared.message} role="alert">{error}</p>
      </div>
    </Intro>
  )
}
