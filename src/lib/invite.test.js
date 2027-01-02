import assert from 'node:assert/strict'
import test from 'node:test'
import { roomId, roomIdFromLink } from './invite.js'

const id = '12345678-1234-1234-1234-123456789abc'
const page = new URL('https://maksimr.github.io/p2p/')

test('roomId accepts only a complete ID', () => {
  assert.equal(roomId(`#${id}`), id)
  for (const hash of ['', '#', '#incomplete', id, `#${id}0`, `#${id.slice(1)}`]) assert.equal(roomId(hash), null)
})

test('roomIdFromLink accepts only call links from this page', () => {
  assert.equal(roomIdFromLink(`${page}#${id}`, page), id)
  assert.equal(roomIdFromLink(`${page}?from=chat#${id}`, page), id)
  assert.equal(roomIdFromLink(page.href, page), null)
  assert.equal(roomIdFromLink(`https://example.com/p2p/#${id}`, page), null)
  assert.equal(roomIdFromLink(`https://maksimr.github.io/other/#${id}`, page), null)
})
