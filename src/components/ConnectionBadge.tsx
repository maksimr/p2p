import { useEffect, useState } from 'preact/hooks'
import styles from './Grid.module.css'
import { readRoute, type Route } from '../utils/connection.ts'

export function ConnectionBadge({ connection }: { connection: RTCPeerConnection }) {
  const [{ route, rtt }, setRoute] = useState<Route>({ route: 'Connecting…' })

  useEffect(() => {
    const read = () => readRoute(connection).then(setRoute)
    read()
    const timer = setInterval(read, 3000)
    return () => clearInterval(timer)
  }, [connection])

  return (
    <span class={styles.connection} data-route={route} title="Connection type and round-trip time">
      {rtt === undefined ? route : `${route} · ${Math.round(rtt * 1000)} ms`}
    </span>
  )
}
