# Contributing to p2p

## Run locally

Use Node.js 22.18+, except 23, and npm.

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

`npm test` runs ESLint, checks CSS Modules, duplicate code, unused files, import boundaries and types, runs the unit tests in `src/` and `scripts/`, then the browser tests in `e2e/`.

Name test files `*.test.ts`. `npm run test:lint` checks test filenames, style, function complexity and dead code, including unused exports. Use `npm run test:lint -- --fix` to apply automatic fixes. `npm run test:types` runs `tsc` with TypeScript 7 via `@typescript/native`. ESLint and the CSS checker still need TypeScript 6 installed as `typescript`.

After you add, rename or remove a class in a `.module.css` file, run `npm run build:css` to update the `.d.ts` file next to it. `npm run test:css` fails if one is out of date or a class is unused.

`npm run test:cpd` looks for copy-pasted code in `src/`, `e2e/` and `scripts/` with [jscpd](https://jscpd.dev). Any clone it finds fails `npm test`.

`npm run test:knip` uses [Knip](https://knip.dev) to find JavaScript and TypeScript files that no entry point imports. The mockup pages are extra entry points in `package.json`.

`npm run test:depcruise` checks file locations and imports in `src/`, `e2e/` and `scripts/` against `.dependency-cruiser.js`. Only `src/main.tsx` imports the session at runtime outside `services/`. Pages, components, hooks and mockups can import its types. Only a component can import from the `assets/`, `hooks/` and `utils/` folders inside its own folder. Keep unit tests beside the module they import, for example `invite.test.ts` beside `invite.ts`.

Run `npm run test:unit` or `npm run test:e2e` to run just the unit or browser tests.

The browser tests connect up to three Chromium tabs with simulated cameras and microphones. They handle Nostr messages in memory and use real WebRTC connections between tabs. Use `*.mock.ts` for mock data and test doubles, as in `e2e/browser.mock.ts`. Use `*.test.utils.ts` for shared test helpers, as in `e2e/call.test.utils.ts`.

## Deployment

After installing Playwright Chromium, run `npm run build:mockups` to render the `Call` component with illustrated video posters. Copy `dist/mockups.png` to `docs/mockups.png` to update the README. CI publishes a fresh image with the app.

Each push to `main` builds and deploys `dist/` to GitHub Pages. Pull requests from the repo owner are squash-merged and deployed once the tests and build pass; open one as a draft to hold it.
