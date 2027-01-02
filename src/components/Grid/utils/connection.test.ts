import assert from 'node:assert/strict'
import test from 'node:test'
import { readRoute } from './connection.ts'

const connection = (stats: Record<string, object>, connectionState: RTCPeerConnectionState = 'connected') => ({
  connectionState,
  getStats: async () => new Map(Object.entries(stats)),
})
const pair = { type: 'candidate-pair', localCandidateId: 'a', remoteCandidateId: 'b', currentRoundTripTime: 0.083 }
const transport = { type: 'transport', selectedCandidatePairId: 'pair' }
const host = { candidateType: 'host' }
const relay = { candidateType: 'relay' }

test('a relay on either side means TURN', async () => {
  assert.deepEqual(await readRoute(connection({ transport, pair, a: host, b: host })), { route: 'Direct', rtt: 0.083 })
  assert.deepEqual(await readRoute(connection({ transport, pair, a: relay, b: host })), { route: 'TURN', rtt: 0.083 })
  assert.deepEqual(await readRoute(connection({ transport, pair, a: host, b: relay })), { route: 'TURN', rtt: 0.083 })
})

test('Firefox marks the selected pair instead of reporting a transport', async () => {
  const stats = { unused: { ...pair, localCandidateId: 'b' }, pair: { ...pair, selected: true }, a: host, b: relay }
  assert.deepEqual(await readRoute(connection(stats)), { route: 'TURN', rtt: 0.083 })
})

test('missing stats give no route or time', async () => {
  assert.deepEqual(await readRoute(connection({})), { route: 'Unknown', rtt: undefined })
  const failing = { ...connection({}), getStats: () => Promise.reject(new Error('closed')) }
  assert.deepEqual(await readRoute(failing), { route: 'Unknown', rtt: undefined })
})

test('a connection that is not connected has no time', async () => {
  const stats = { transport, pair, a: host, b: host }
  assert.deepEqual(await readRoute(connection(stats, 'connecting')), { route: 'Connecting…' })
})
