# Working on p2p

This is a browser-only video call app built with Preact, TypeScript, Vite and Trystero. You don't need a local signaling server.

## Run locally

Use Node.js 22.18 or newer, except 23, and npm. CI uses Node 24.

```sh
npm ci
npx playwright install chromium --only-shell
npm run dev
```

Use localhost or HTTPS for camera and microphone access. To test two live feeds on a Mac with Safari, open the second call link in another browser. Safari can pause capture in the first tab.

## Changing a call

- `src/main.tsx` chooses Home, Join or Call. Opening an invite must not join the room or request devices until the visitor clicks "Join call".
- `src/utils/invite.ts` validates room IDs and pasted links. Keep the ID in the URL fragment. It doubles as the Trystero password, so never log it or put it in a query string.
- `src/services/session.ts` owns room membership and publishes `CallSession` snapshots to the UI. Keep the local participant first in `people`. The data-channel answerer offers media first because simultaneous offers can mute Safari tracks.
- `src/services/media.ts` owns local tracks. Keep `paused` for browser interruptions distinct from `off`. Stop tracks that arrive after the user leaves.

## TypeScript and styles

Use explicit `.ts` and `.tsx` extensions for local imports and `import type` for types. Node runs the tests and scripts directly, so keep TypeScript syntax erasable.

Put one component or one hook in each file, never both. `npm run test:lint` rejects a second one.

Give each component its own folder, as in `src/components/Icon/Icon.tsx`. Put files only it uses in the same folder: styles and private child components at the top level, the rest in `assets/`, `hooks/` or `utils/`. Deleting the folder should remove everything the component owns. Keep code with several users in `src/assets/`, `src/hooks/` or `src/utils/`.

Keep each `.module.css` beside its component. After adding, renaming or removing classes, run `npm run build:css` and commit the generated `.module.css.d.ts` files with the CSS. `npm run test:css` rejects stale declarations and unused classes.

## Verification

- Run `npm run test:lint` before handing off changes. Use `npm run test:lint -- --fix` for automatic fixes. Keep functions within 15 cyclomatic complexity, 3 levels of nesting, 3 parameters and 30 statements. Remove dead code instead of suppressing lint errors.
- Name tests `*.test.ts`, mock data and test doubles `*.mock.ts`, and shared test helpers `*.test.utils.ts`. Put unit tests beside the code in `src/` or `scripts/`. Run one with `node --test src/utils/invite.test.ts`.
- Cover call behavior in the `e2e/*.test.ts` file for that feature: `join`, `theme`, `layout`, `labels` or `camera`. Shared steps are in `e2e/call.test.utils.ts`. Files run in parallel. Run one file with `npx playwright test camera` or one case with `npx playwright test -g 'three people'`. Playwright starts Vite on port 5175. Tests use simulated media devices and in-memory Nostr relays from `e2e/browser.mock.ts`, but real WebRTC between tabs.
- To match CI, run `npm test` and then `npm run build`. The test command runs ESLint, checks CSS, rejects copy-pasted code (`npm run test:cpd`) and unused files (`npm run test:knip`), checks file locations and imports (`npm run test:depcruise`), runs TypeScript, then runs unit and browser tests. The build uses a relative base for GitHub Pages.

## Commit messages and releases

Use Conventional Commits: `type(scope): Short imperative summary`. Name the affected area, keep the subject within 72 characters and explain the change and its reason in the body after a blank line. For example:

```text
fix(forms): Keep unsaved changes when saving fails

The form clears as soon as the user clicks Save. Wait until the save
succeeds so users can retry without retyping their changes.
```

Release notes use the subjects of `feat`, `fix` and `perf` commits, without the prefix. Write them for users. Mark incompatible changes with `!` before the colon and a one-line `BREAKING CHANGE: ...` footer explaining how to upgrade.

Keep owner PRs targeting `main` in draft if they need review. `.github/workflows/pages.yml` automatically squash-merges and deploys them once they leave draft and pass CI.
