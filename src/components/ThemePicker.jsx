import { ThemeIcon } from '../assets/Icons.jsx'

const colorScheme = document.querySelector('meta[name=color-scheme]')

function changeTheme(event) {
  colorScheme.content = event.target.value
  localStorage.setItem('p2p-theme', event.target.value) // index.html reads this before first paint.
}

export function ThemePicker() {
  return (
    <label for="theme">
      <ThemeIcon />
      <span>Theme</span>
      <select id="theme" title="Theme" value={colorScheme.content} onChange={changeTheme}>
        <option value="light dark">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  )
}
