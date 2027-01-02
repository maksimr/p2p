import styles from './Grid.module.css'
import { useSpeaker } from './hooks/useSpeaker.ts'
import type { Person } from '../../services/session.ts'
import type { CallSettings } from '../Settings/Settings.tsx'
import { Tile } from './Tile.tsx'

export function Grid({ people, rear, settings }: { people: Person[]; rear: boolean; settings: CallSettings }) {
  const guests = people.slice(1)
  let layout = guests.length ? settings.layout : 'auto'
  if (layout === 'auto' && guests.length > 1) layout = 'sidebar'
  const speaker = useSpeaker(guests, layout === 'spotlight' || layout === 'sidebar')

  return (
    <div
      class={`${styles.grid} ${rear ? styles.rear : ''} ${guests.length ? '' : styles.alone}`}
      data-layout={layout}
      style={{ '--columns': Math.ceil(Math.sqrt(people.length)), '--guests': guests.length }}
    >
      {people.map(person => <Tile key={person.id} person={person} speaking={person.id === speaker} settings={settings} />)}
    </div>
  )
}
