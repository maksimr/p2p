export type Route = {
  route: 'Connecting…' | 'Direct' | 'TURN' | 'Unknown'
  rtt?: number // Round-trip time in seconds
}

export async function readRoute(connection: Pick<RTCPeerConnection, 'connectionState' | 'getStats'>): Promise<Route> {
  const stats: ReadonlyMap<string, any> = await connection.getStats().catch(() => new Map())
  if (connection.connectionState !== 'connected') return { route: 'Connecting…' }

  const reports = [...stats.values()]
  const transport = reports.find(s => s.type === 'transport' && s.selectedCandidatePairId)
  const pair = stats.get(transport?.selectedCandidatePairId)
    ?? reports.find(s => s.type === 'candidate-pair' && s.selected) // Firefox
  const localType = stats.get(pair?.localCandidateId)?.candidateType
  const remoteType = stats.get(pair?.remoteCandidateId)?.candidateType

  let route: Route['route'] = 'Unknown'
  if (localType === 'relay' || remoteType === 'relay') route = 'TURN'
  else if (localType && remoteType) route = 'Direct'
  return { route, rtt: pair?.currentRoundTripTime }
}
