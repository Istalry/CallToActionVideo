# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A desktop app (Electron + React 19 + Vite + TypeScript + Tailwind) that renders an animated "Subscribe"-style call-to-action on a canvas and exports it as a transparent video for OBS and video editors. The README marks the project as AI-generated and unmaintained.

## Commands

```powershell
npm install                # also what 1-setup_project.bat runs
npm run dev                # Vite dev server only (http://localhost:5173), browser preview
npm run electron:dev       # Vite + Electron together; use this to test export
npm run build              # tsc -b (app, vite config AND electron/) then vite build -> dist/
npm run lint               # eslint .
npm test                   # vitest run (tests/)
npx vitest run tests/service.test.ts   # one test file
npm run electron:build     # build + tsc -p electron + electron-builder -> dist-electron/release/
```

- Tests cover the updater and its banner only. Verify rendering and export changes by running the app. CI (`.github/workflows/ci.yml`) runs lint, tests and build on pushes to `main` and on pull requests.
- `tsc -b` uses project references in `tsconfig.json`: `tsconfig.app.json` (src/), `tsconfig.node.json` (vite.config.ts), `electron/tsconfig.json` (compiles to `dist-electron/`, which holds the `package.json` `main`), and `tests/tsconfig.json` (type check only).
- Packaging copies `node_modules/ffmpeg-static/ffmpeg.exe` into resources. The build targets Windows only (NSIS + dir).
- `dependencies` holds only what the main process needs at runtime (`electron-updater`, `ffmpeg-static`). Vite bundles the renderer's packages, so they go in `devDependencies`. The `files` list keeps earlier builds and a second `ffmpeg.exe` out of the package; `scripts/check-package.mjs` enforces it.

## Architecture

### One render function, two drivers

`renderFrame()` in `src/features/generator/renderLoop.ts` draws one frame from `(ctx, width, height, timeMs, state, assets, particlesRef, scale)`. It holds all visual logic: timeline, box, logo, text, cursor, click reaction, confetti. Two callers drive it:

- **Preview**: `src/hooks/useCanvasRender.ts` runs a `requestAnimationFrame` loop at a fixed 1280×720 (or 720×1280) canvas, using wall-clock time.
- **Export**: `src/features/generator/offlineExporter.ts` renders on an offscreen canvas at the chosen resolution × `superSampling`, stepping time in fixed 1/60 s increments.

Any visual change goes in `renderFrame` and shows up in both. Keep it side-effect free apart from the `particlesRef` it is handed.

### Coordinate system

`renderFrame` draws in a logical space 1920 px wide (landscape) or 1080 px wide (portrait). Callers pass `scale = physicalWidth / logicalWidth`, and `renderFrame` applies it with `ctx.scale`. Use logical units for sizes and positions; after resetting a transform, restore the global scale with `ctx.setTransform(scale, 0, 0, scale, 0, 0)`.

### Timeline

All timings multiply by `animation.duration` (D): enter 0–1000·D ms, click at 2500·D ms, exit from 5000·D ms, loop length 6000·D ms. The exporter renders exactly one loop (`6 s × D` at 60 fps). Change both places if you change the loop length.

### Particles

Particles live in a mutable ref, not in the store. They spawn in a 50 ms window after the click and clear when `tMs < 100`. They step once per rendered frame, so their motion depends on frame rate (preview rAF vs. fixed 60 fps export). Spawn values use `Math.random()`; `particles.seed` only seeds the noise field (`src/utils/noise.ts`).

### State

`src/store/useStore.ts` is one Zustand store (`CTAState`) holding every setting plus its setters. Nested objects (`ctaColors`, `subscribedColors`, `animation`, `cursor`, `particles`, `imageTransform`) use partial-merge setters.

Config save/load (`src/utils/fileUtils.ts`) serializes the whole store to JSON. `loadConfig` merges only keys that exist in the current store and shallow-merges the nested objects listed above. When you add a nested settings object, add its key to that list in `loadConfig`, or old configs will overwrite it wholesale.

Images (logo, particle image) are stored as data/object URLs in the store. `useCanvasRender` loads them into `HTMLImageElement` refs and returns `getAssets()`, which `CanvasPreview` calls when an export starts.

The store lives in memory only. `serializeDesign` (`src/utils/designSession.ts`) turns it into JSON with the images embedded, so an update can restore it after the restart.

### Export pipeline (Electron IPC)

1. `offlineExporter` calls `window.electron.selectSavePath(format)`, which opens the native save dialog.
2. `ffmpegStart` spawns ffmpeg with `-f image2pipe -vcodec png -i -`. The output extension picks the codec: `.mov` → ProRes 4444 (`prores_ks`, `yuva444p10le`); otherwise → VP9 (`libvpx-vp9`, `yuva420p`).
3. Each frame goes `canvas.toBlob('image/png')` → `ffmpegFeed(ArrayBuffer)`, which writes to ffmpeg stdin and respects backpressure (`drain`).
4. `ffmpegFinish` closes stdin and waits for exit; main reveals the file in Explorer when ffmpeg succeeds. If the export fails, `ffmpegCancel` stops ffmpeg.

`electron/exportTracker.ts` records that an export is running, from the save dialog until ffmpeg exits. The updater depends on it, so keep every new export path inside it.

The IPC surface has three matching definitions. Keep them in sync when you change it:
- `electron/main.ts` (export) and `electron/updater/index.ts` (updates) (`ipcMain.handle`)
- `electron/preload.ts` (`contextBridge` → `window.electron`)
- `src/electron.d.ts` (types)

In dev, ffmpeg comes from `ffmpeg-static`; when packaged, from `process.resourcesPath/ffmpeg.exe`.

### One-click updates

The main process owns the update state. The renderer shows it (`src/features/updates/`) and sends clicks.

- `service.ts`: the state machine and the order of an update. It takes its dependencies as arguments, so tests never download anything.
- `index.ts`: connects the service to GitHub, IPC, the window and the quit. It checks at start, then once a day.
- `backend.ts`: the only file that touches `electron-updater`.
- `signature.ts`: the public key and the Ed25519 check of `latest.yml`.
- `helper.ts`: the PowerShell script that waits for the app to exit, installs silently and starts the app again.
- `environment.ts`: detects an installed copy, a second open window and the `--update-feed` test switch.

These files are in `electron/updater/`. An update runs in this order: verify the signature, download, compare the installer's SHA-512 with the signed one, wait for a running export, save the design, quit, install, reopen.

Rules to keep:
- Verify the signature before downloading the installer, and the hash after. Never trust `electron-updater`'s own copy of `latest.yml`.
- Install only the version the last check found. The renderer never chooses one.
- Do not change `UPDATE_PUBLIC_KEY`, except in a release signed with the old key. Otherwise installed copies refuse every later update.
- Keep `appId`, `productName` and the package `name`. They locate existing installs, user data and the update cache.
- Keep the installer's file name free of spaces and with the version in it. GitHub renames spaces, and partial downloads find the old block map by replacing the version in the URL.

**Partial downloads:** the setup leaves a copy of itself in `%LOCALAPPDATA%\call-to-action-video-updater`. `electron-updater` rebuilds the next installer from it and fetches only the blocks that differ between the two `.blockmap` files. Any mismatch falls back to the full download. `electron/installer.nsh` keeps that cache clean.

**Test an update without a release:** package two versions with another `appId`, `productName` and `name` (`extraMetadata`). Sign the newer `latest.yml` with `scripts/sign-release.mjs`, serve it on loopback, and start the older install with `--update-feed=http://127.0.0.1:<port>`. Empty the cache's `pending` folder between runs, or the app reuses the last download.

### Web-only export is not wired up

The README and `docs/` describe a `MediaRecorder` fallback for the browser (`src/features/generator/exporter.ts`, `src/hooks/useVideoExport.ts`). Nothing uses it: the Export button always calls the Electron exporter, so export fails under plain `npm run dev` in a browser because `window.electron` is undefined.

## Releasing

1. Run `npm version X.Y.Z --no-git-tag-version` and add a `## X.Y.Z` section to `CHANGELOG.md`. It becomes the release notes.
2. Commit, push `main` and wait for green CI.
3. Push the tag `vX.Y.Z`. `.github/workflows/release.yml` refuses a tag that differs from `package.json`, then tests, packages, signs, verifies and publishes four files: the installer, its `.blockmap`, `latest.yml` and `latest.yml.sig`.

- Never move a published tag or replace its files. Publish the next patch version instead.
- Keep the files of old releases: the next update reads the old block map.
- The private key is the `UPDATE_SIGNING_KEY` repository secret. Never print it or commit it.
- Pushing a change to `.github/workflows/` needs a login with GitHub's `workflow` scope.

## Conventions (from docs/)

- `docs/technical_guidelines.md`: strict typing (avoid `any`), UI components only read and write the store, rendering stays pure, canvas updates happen outside React renders via refs.
- `docs/design_guidelines.md`: dark theme, neon purple accent, dense 12–14 px controls, sidebar grouped into collapsible `Section`s, checkerboard preview background. Theme tokens (`background`, `surface`, `primary`, `secondary`, `accent`) are in `tailwind.config.js`; reusable UI atoms are in `src/components/ui/`.
- Default animation easing is `easeOutExpo` ("smooth"); `elastic` and `bounce` come from `src/utils/easings.ts`.
