import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { Icon } from '../components/Icon/Icon.tsx'
import { IconName } from '../components/Icon/Icon.const.ts'
import styles from './Call.module.css'
import shared from '../assets/styles/Shared.module.css'
import { CopyLink } from '../components/CopyLink/CopyLink.tsx'
import { Grid } from '../components/Grid/Grid.tsx'
import { Header } from '../components/Header/Header.tsx'
import { Settings, type CallSettings } from '../components/Settings/Settings.tsx'
import type { CallSession } from '../services/session.ts'

export function Call({ call }: { call: CallSession }) {
  const [settings, setSettings] = useState<CallSettings>({ layout: 'auto', names: false, connections: false })
  const settingsDialog = useRef<HTMLDialogElement>(null)
  const copyButton = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => copyButton.current!.focus(), [])

  const alone = call.people.length === 1
  const waiting = alone && !call.blocked
  const paused = [call.audio === 'paused' && 'Microphone', call.video === 'paused' && 'Camera'].filter(Boolean)
  const copyFailed = () => call.showNotice('Copy the call link from your address bar.')
  const flipLabel = call.rear ? 'Switch to front camera' : 'Switch to back camera'

  return (
    <>
      <Header>
        <p class={styles.count} role="status"><span>{call.people.length}</span><span class={styles.srOnly}> in the call</span></p>
        {waiting
          ? <Icon name={IconName.Lock} class={styles.secure} label="End-to-end encrypted" />
          : <CopyLink label="Copy link" onFail={copyFailed} />}
      </Header>

      <main id="call" class={`${styles.call} ${alone ? styles.alone : ''}`} aria-label="Video call">
        <div class={styles.stage}>
          <Grid people={call.people} rear={call.rear} settings={settings} />
          {waiting && (
            <div class={styles.waiting}>
              <h2>Just you here</h2>
              <p><span class={styles.share}>Share the call link privately.</span><span class={styles.paste}>Paste the link into a message.</span><br />Anyone with the link can join.</p>
              <CopyLink primary label="Copy call link" buttonRef={copyButton} onFail={copyFailed} />
            </div>
          )}
          {alone && call.blocked && (
            <div role="alert">
              <h2>Mic and camera off</h2>
              <p>Allow access in your browser, then tap the mic or camera below to try again.</p>
            </div>
          )}
        </div>
        <p class={shared.message} role="status">
          {paused.length > 0 && `Capture paused. Another tab may be using your devices. Select ${paused.join(' and ')} to resume here.`}
        </p>
        <p class={shared.message} role="alert">{call.notice}</p>
        <div class={styles.controls}>
          <button aria-label="Microphone" aria-pressed={call.audio === 'on'} disabled={call.capturing.includes('audio')} onClick={() => call.toggle('audio')}>
            <Icon name={IconName.Microphone} off={call.audio !== 'on'} />
          </button>
          <button aria-label="Camera" aria-pressed={call.video === 'on'} disabled={call.capturing.includes('video')} onClick={() => call.toggle('video')}>
            <Icon name={IconName.Camera} off={call.video !== 'on'} />
          </button>
          {call.canSwitchCamera && (
            <button aria-label={flipLabel} title={flipLabel} disabled={call.video !== 'on' || call.capturing.includes('video')} onClick={call.switchCamera}>
              <Icon name={IconName.Flip} />
            </button>
          )}
          <button aria-label="Settings" aria-haspopup="dialog" title="Settings" onClick={() => settingsDialog.current!.showModal()}><Icon name={IconName.More} /></button>
          <button class={styles.leave} aria-label="Leave" title="Leave" onClick={call.leave}><Icon name={IconName.Leave} /></button>
        </div>
      </main>

      <Settings dialogRef={settingsDialog} settings={settings} onChange={changes => setSettings({ ...settings, ...changes })} />
    </>
  )
}
