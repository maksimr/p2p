import { useEffect, useState } from 'preact/hooks'
import type { Person } from '../../../services/session.ts'

// Returns the ID of the loudest guest, or the first guest until somebody speaks.
export function useSpeaker(guests: Person[], active: boolean) {
  const [speaker, setSpeaker] = useState<string | null>(null)

  useEffect(() => {
    if (!active || guests.length < 2) return
    function follow() {
      let next: string | undefined
      let loudest = 0.02 // Keep the last speaker during pauses and background noise.
      for (const { id, connection } of guests) {
        const audio = connection?.getReceivers().find(r => r.track.kind === 'audio')
        const level = audio?.getSynchronizationSources?.()[0]?.audioLevel
        if (level && level > loudest) {
          next = id
          loudest = level
        }
      }
      if (next) setSpeaker(next)
    }
    follow()
    const timer = setInterval(follow, 1200)
    return () => clearInterval(timer)
  }, [active, guests.map(guest => guest.id).join()])

  return guests.some(guest => guest.id === speaker) ? speaker : guests[0]?.id
}
