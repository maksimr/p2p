import { joinRoom } from 'trystero'
import { createMedia, type DeviceState, type Kind } from './media.ts'

type Sharing = { audio: boolean; video: boolean }

export type Person = Partial<Sharing> & {
  id: string
  label: string
  connection?: RTCPeerConnection // Only guests have one.
  stream?: MediaStream
}

export type CallSession = {
  people: Person[] // You are always first.
  audio: DeviceState
  video: DeviceState
  capturing: Kind[] // Devices that are starting
  rear: boolean
  canSwitchCamera: boolean
  blocked: boolean
  notice: string
  toggle: (kind: Kind) => void
  switchCamera: () => void
  showNotice: (notice: string) => void
  leave: () => void
}

// Joins a room. Passes the whole call, its state and actions, to onChange every time it changes.
export function startSession(id: string, onChange: (call: CallSession) => void) {
  const room = joinRoom({
    appId: 'maksimr/p2p',
    password: id,
    identity: 'none',
    // Public demo credentials published at https://turn.evan-brass.net/
    turnConfig: [{
      urls: [
        'turn:turn.evan-brass.net',
        'turn:turn.evan-brass.net:8743',
        'turn:turn.evan-brass.net?transport=tcp',
        'turns:turn.evan-brass.net:443?transport=tcp',
      ],
      username: 'user',
      credential: 'password',
    }],
  }, id)
  history.replaceState(null, '', '#' + id)

  const receivers = new Set<string>()
  const media = createMedia({
    onChange: () => share(),
    onReplace(previous, track) {
      if (receivers.size) room.replaceTrack(previous, track, { target: [...receivers] }).catch(shareFailed)
    },
    onSwitchFailed: () => showNotice('Could not switch cameras.'),
  })
  let guestNumber = 0
  let left = false

  let call: CallSession = {
    people: [{ id: 'self', label: 'You' }],
    audio: 'off',
    video: 'off',
    capturing: [],
    rear: false,
    canSwitchCamera: false,
    blocked: false,
    notice: '',
    toggle: kind => media.toggle(kind) || capture([kind]),
    switchCamera: () => capture(['video'], media.switchCamera),
    showNotice,
    leave,
  }

  function update(changes: Partial<CallSession>) {
    call = { ...call, ...changes }
    onChange(call)
  }

  function showStream(personId: string, stream: MediaStream, metadata?: Partial<Sharing>) {
    const shown = { stream, audio: !!metadata?.audio, video: !!metadata?.video }
    update({ people: call.people.map(person => person.id === personId ? { ...person, ...shown } : person) })
  }

  function showNotice(notice: string) {
    update({ notice })
  }

  function shareFailed() {
    showNotice('Could not share your media. Leave and rejoin to retry.')
  }

  room.onPeerJoin(async ({ peerId }) => {
    const connection = room.getPeers()[peerId].connection! // Null only with Trystero's scale plugin.
    update({ people: [...call.people, { id: peerId, label: `Guest ${++guestNumber}`, connection }] })

    // Let the data-channel answerer offer media first. Simultaneous offers can mute Safari tracks.
    if (connection.localDescription?.type === 'answer') {
      await initialCapture
      if (left || connection.signalingState === 'closed') return
      // A guest without devices still needs an offer to receive the other person's video.
      if (!media.stream.active) connection.addTransceiver('video', { direction: 'recvonly' })
      beginSharing()
    } else {
      connection.addEventListener('signalingstatechange', function onAnswer() {
        if (connection.signalingState !== 'stable') return
        connection.removeEventListener('signalingstatechange', onAnswer)
        beginSharing()
      })
    }

    function beginSharing() {
      receivers.add(peerId)
      if (media.stream.active) share(peerId)
    }
  })
  room.onPeerStream((stream, { peerId, metadata }) => showStream(peerId, stream, metadata as Partial<Sharing>))
  room.onPeerLeave(({ peerId }) => {
    receivers.delete(peerId)
    update({ people: call.people.filter(person => person.id !== peerId) })
  })
  room.onError(({ code }) => {
    if (code === 'relay-failed') showNotice('Could not reach the public relays. Check your connection and reload.')
    if (code === 'peer-connect-failed') showNotice('Could not connect to a participant. Try another network.')
  })

  function share(target?: string) {
    const audio = media.stateOf('audio')
    const video = media.stateOf('video')
    const metadata = { audio: audio === 'on', video: video === 'on' }
    update({ audio, video, rear: media.isRear() })
    showStream('self', media.stream, metadata)
    if (!receivers.size) return
    room.addStream(media.stream, { target: target ?? [...receivers], metadata }).catch(shareFailed)
  }

  async function capture(kinds: Kind[], open: (kinds: Kind[]) => Promise<void> = media.capture) {
    update({ capturing: [...call.capturing, ...kinds], notice: '' })
    try {
      await open(kinds)
      if (left) return
      update({ blocked: false })
      if (kinds.includes('video')) media.canSwitchCamera().then(canSwitchCamera => update({ canSwitchCamera }))
    } catch {
      const blocked = !media.stream.active
      update({ blocked })
      if (!blocked || call.people.length > 1) showNotice('Check your device permissions. Use the mic or camera button to try again.')
    } finally {
      update({ capturing: call.capturing.filter(kind => !kinds.includes(kind)) })
    }
  }

  const initialCapture = capture(['audio', 'video'])

  function disconnect() {
    left = true
    media.stop()
    return room.leave()
  }
  window.onpagehide = disconnect

  async function leave() {
    await disconnect()
    history.replaceState(null, '', location.pathname)
    location.reload()
  }
}
