# p2p

A small group video call app built with [Trystero](https://github.com/dmotz/trystero) and WebRTC. No account or signaling server to run.

## Run locally

Use Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open the localhost URL, click **Start a call**, and allow camera and microphone access. Copy the call link and open it in another tab to test. Mute one tab to avoid feedback.

## Call other people

Run `npm run build` and serve the contents of `dist/` on a static HTTPS host. A localhost link only works on your own device. Everyone should use the same hosted URL.

Share the call link privately. Anyone who has it can join. Opening the link does not start capture until the visitor clicks **Join call**. If a device is unavailable or access is denied, use the mic and camera buttons to retry separately.

## How it connects

The random invite in the URL fragment is the room ID and Trystero password. The browser does not send the fragment to the web host. Trystero exchanges encrypted connection offers through public Nostr relays and uses STUN for address discovery. Participants can see each other's network addresses.

Each browser sends encrypted media directly to every other participant, so upload usage grows with the group. This works best for small calls. There is no TURN fallback for networks that block direct connections.

## Test

```sh
npx playwright install chromium --only-shell
npm test
```

The Playwright test connects three Chromium tabs with simulated cameras and microphones. It handles Nostr messages in memory and uses real WebRTC connections between tabs.
