# p2p

A small group video call app built with [Preact](https://preactjs.com/), [Trystero](https://github.com/dmotz/trystero) and WebRTC. No account or signaling server to run.

## Run locally

Use Node.js 22.18+ and npm.

```sh
npm ci
npm run dev
```

Open the localhost URL, click **Start a call**, and allow camera and microphone access. Copy the call link and open it in another tab to test. Mute one tab to avoid feedback.

[Safari only lets one tab capture the camera and microphone at a time](https://webkit.org/blog/7763/a-closer-look-into-webrtc/). To test two live feeds on one Mac, open the second link in another browser. If capture pauses, use the camera or mic button to resume in that tab.

## Call other people

[Open p2p on GitHub Pages](https://maksimr.github.io/p2p/). Each push to `main` builds and deploys `dist/`. Pull requests from the repo owner are squash-merged and deployed once the tests and build pass; open one as a draft to hold it. A localhost link only works on your own device.

Share the call link privately. Anyone who has it can join. Opening the link does not start capture until the visitor clicks **Join call**. If a device is unavailable or access is denied, use the mic and camera buttons to retry separately.

## How it connects

The random invite in the URL fragment is the room ID and Trystero password. The browser does not send the fragment to the web host. Trystero exchanges encrypted connection offers through public Nostr relays and uses STUN for address discovery. Participants can see each other's network addresses.

WebRTC prefers direct connections. If a carrier NAT or firewall blocks them, the browsers can use [Evan Brass's public TURN relay](https://turn.evan-brass.net/), including TURN over TLS on port 443. Browsers contact the relay during connection setup even if the call ends up direct. The relay can see IP addresses and traffic volume, but not the contents of the call.

This free relay has no uptime guarantee. Networks that block UDP may still fail to connect, even with TLS enabled. Each browser sends a separate stream to every other participant, so small groups work best.

## Test

```sh
npx playwright install chromium --only-shell
npm test
```

`npm test` runs ESLint, checks CSS Modules, duplicate code and types, runs the unit tests next to the code in `src/`, then the browser tests in `e2e/`.

Run `npm run test:lint` to check style, function complexity and dead code, including unused exports. Use `npm run test:lint -- --fix` to apply automatic fixes. `npm run test:types` runs `tsc` with TypeScript 7 via `@typescript/native`. ESLint and the CSS checker still need TypeScript 6 installed as `typescript`.

After you add, rename or remove a class in a `.module.css` file, run `npm run build:css` to update the `.d.ts` file next to it. `npm run test:css` fails if one is out of date or a class is unused.

`npm run test:cpd` looks for copy-pasted code in `src/`, `e2e/` and `scripts/` with [jscpd](https://jscpd.dev). Any clone it finds fails `npm test`.

Run `npm run test:unit` or `npm run test:e2e` to run just the unit or browser tests.

The browser tests connect up to three Chromium tabs with simulated cameras and microphones. They handle Nostr messages in memory and use real WebRTC connections between tabs. The fakes are in `e2e/fakes.js`.
