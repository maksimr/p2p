import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { CameraIcon, FlipIcon, LeaveIcon, LockIcon, MicrophoneIcon, MoreIcon } from '../assets/Icons.tsx'
import { CopyLink } from '../components/CopyLink.tsx'
import { Grid } from '../components/Grid.tsx'
import { Settings, type CallSettings } from '../components/Settings.tsx'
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
      <header>
        <div class="logo">p2p</div>
        <p id="count" class="row" role="status"><span>{call.people.length}</span><span class="sr-only"> in the call</span></p>
        {waiting
          ? <LockIcon class="secure" label="End-to-end encrypted" />
          : <CopyLink label="Copy link" onFail={copyFailed} />}
      </header>

      <main id="call" class={alone ? 'alone' : ''} aria-label="Video call">
        <div class="stage">
          <Grid people={call.people} rear={call.rear} settings={settings} />
          {waiting && (
            <div id="waiting">
              <h2>Just you here</h2>
              <p><span class="share">Share the call link privately.</span><span class="paste">Paste the link into a message.</span><br />Anyone with the link can join.</p>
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
        <p class="message" role="status">
          {paused.length > 0 && `Capture paused. Another tab may be using your devices. Select ${paused.join(' and ')} to resume here.`}
        </p>
        <p class="message" role="alert">{call.notice}</p>
        <div class="controls row">
          <button aria-label="Microphone" aria-pressed={call.audio === 'on'} disabled={call.capturing.includes('audio')} onClick={() => call.toggle('audio')}>
            <MicrophoneIcon off={call.audio !== 'on'} />
          </button>
          <button aria-label="Camera" aria-pressed={call.video === 'on'} disabled={call.capturing.includes('video')} onClick={() => call.toggle('video')}>
            <CameraIcon off={call.video !== 'on'} />
          </button>
          {call.canSwitchCamera && (
            <button aria-label={flipLabel} title={flipLabel} disabled={call.video !== 'on' || call.capturing.includes('video')} onClick={call.switchCamera}>
              <FlipIcon />
            </button>
          )}
          <button aria-label="Settings" aria-haspopup="dialog" title="Settings" onClick={() => settingsDialog.current!.showModal()}><MoreIcon /></button>
          <button id="leave" aria-label="Leave" title="Leave" onClick={call.leave}><LeaveIcon /></button>
        </div>
      </main>

      <Settings dialogRef={settingsDialog} settings={settings} onChange={changes => setSettings({ ...settings, ...changes })} />
    </>
  )
}
