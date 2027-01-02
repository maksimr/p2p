import type { TargetedEvent } from 'preact'
import { ThemeIcon } from '../assets/Icons.tsx'
import styles from '../assets/styles/ThemePicker.module.css'

const colorScheme = document.querySelector<HTMLMetaElement>('meta[name=color-scheme]')!

function changeTheme({ currentTarget }: TargetedEvent<HTMLSelectElement>) {
  colorScheme.content = currentTarget.value
  localStorage.setItem('p2p-theme', currentTarget.value) // index.html reads this before first paint.
}

export function ThemePicker({ iconOnly }: { iconOnly?: boolean }) {
  return (
    <label for="theme" class={iconOnly ? styles.iconOnly : undefined}>
      {iconOnly && <ThemeIcon />}
      <span>Theme</span>
      <select id="theme" class={styles.select} title="Theme" value={colorScheme.content} onChange={changeTheme}>
        <option value="light dark">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  )
}
