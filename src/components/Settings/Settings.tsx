import type { ComponentChildren, RefObject } from 'preact'
import styles from './Settings.module.css'
import shared from '../../assets/styles/Shared.module.css'
import { ThemePicker } from '../ThemePicker/ThemePicker.tsx'

type Layout = 'auto' | 'tiled' | 'spotlight' | 'sidebar'

export type CallSettings = { layout: Layout; names: boolean; connections: boolean }

type Props = {
  dialogRef: RefObject<HTMLDialogElement | null>
  settings: CallSettings
  onChange: (changes: Partial<CallSettings>) => void
}

const layouts: { value: Layout; label: string; icon: ComponentChildren }[] = [
  { value: 'auto', label: 'Auto', icon: <><rect width="42" height="30" opacity=".4" /><rect x="23" y="15" width="16" height="12" /></> },
  { value: 'tiled', label: 'Tiled', icon: <><rect width="20" height="14" /><rect x="22" width="20" height="14" /><rect y="16" width="20" height="14" /><rect x="22" y="16" width="20" height="14" /></> },
  { value: 'spotlight', label: 'Spotlight', icon: <rect width="42" height="30" /> },
  { value: 'sidebar', label: 'Sidebar', icon: <><rect width="29" height="30" /><rect x="31" width="11" height="9" /><rect x="31" y="11" width="11" height="8" /><rect x="31" y="21" width="11" height="9" /></> },
]

export function Settings({ dialogRef, settings, onChange }: Props) {
  return (
    <dialog class={styles.settings} aria-labelledby="settings-title" ref={dialogRef}>
      <h2 id="settings-title">Call settings</h2>
      <form method="dialog">
        <fieldset class={styles.layouts}>
          <legend>Layout</legend>
          {layouts.map(({ value, label, icon }) => (
            <label key={value}>
              <svg viewBox="0 0 42 30" aria-hidden="true">{icon}</svg>
              {label}
              <input type="radio" name="layout" checked={settings.layout === value} onChange={() => onChange({ layout: value })} />
            </label>
          ))}
        </fieldset>
        <label>
          Show names
          <input class={styles.switch} type="checkbox" role="switch" checked={settings.names} onChange={event => onChange({ names: event.currentTarget.checked })} />
        </label>
        <label>
          Show connection indicators
          <input class={styles.switch} type="checkbox" role="switch" checked={settings.connections} onChange={event => onChange({ connections: event.currentTarget.checked })} />
        </label>
        <ThemePicker />
        <button class={shared.primary}>Done</button>
      </form>
    </dialog>
  )
}
