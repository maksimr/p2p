# Contributing to p2p

## Run locally

Use Node.js 22.18+ and npm.

```sh
npm ci
npm run dev
```

Open the localhost URL, click **Start a call**, and allow camera and microphone access. Copy the call link and open it in another tab to test. Mute one tab to avoid feedback. A localhost link only works on your own device.

[Safari only lets one tab capture the camera and microphone at a time](https://webkit.org/blog/7763/a-closer-look-into-webrtc/). To test two live feeds on one Mac, open the second link in another browser. If capture pauses, use the camera or mic button to resume in that tab.

## Test

```sh
npx playwright install chromium --only-shell
npm test
```

`npm test` runs ESLint, checks CSS Modules, duplicate code and types, runs the unit tests next to the code in `src/`, then the browser tests in `e2e/`.

Run `npm run lint` to check style, function complexity and dead code, including unused exports. Use `npm run lint -- --fix` to apply automatic fixes. `tsc` uses TypeScript 7 via `@typescript/native`. ESLint and the CSS checker still need TypeScript 6 installed as `typescript`.

After you add, rename or remove a class in a `.module.css` file, run `npm run css:types` to update the `.d.ts` file next to it. `npm test` fails if one is out of date or a class is unused.

`npm run cpd` looks for copy-pasted code in `src/`, `e2e/` and `scripts/` with [jscpd](https://jscpd.dev). Any clone it finds fails `npm test`.

The browser tests connect up to three Chromium tabs with simulated cameras and microphones. They handle Nostr messages in memory and use real WebRTC connections between tabs. The fakes are in `e2e/fakes.ts`.

## Deployment

Each push to `main` builds and deploys `dist/` to GitHub Pages. Pull requests from the repo owner are squash-merged and deployed once the tests and build pass; open one as a draft to hold it.
