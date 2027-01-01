# p2p

A small group video call app built with [Trystero](https://github.com/dmotz/trystero) and WebRTC. No account or signaling server to run.

## Run locally

Use Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open the localhost URL, click **Start a call**, and allow camera and microphone access. Copy the call link and open it in another tab to test. Mute one tab to avoid feedback.

[Safari only lets one tab capture the camera and microphone at a time](https://webkit.org/blog/7763/a-closer-look-into-webrtc/). To test two live feeds on one Mac, open the second link in another browser. If capture pauses, use the camera or mic button to resume in that tab.

## Call other people

[Open p2p on GitHub Pages](https://maksimr.github.io/p2p/). Each push to `main` builds and deploys `dist/`. A localhost link only works on your own device.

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
