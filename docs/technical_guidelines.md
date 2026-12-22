# Technical Guidelines & Code Structure

## Technology Stack
We will utilize a **Web Application** architecture hosted on GitHub Pages. This offers the best balance of accessibility and performance.

-   **Framework**: [React](https://react.dev/) (via [Vite](https://vitejs.dev/))
    -   Fast development, component-based, excellent ecosystem.
-   **Language**: **TypeScript**
    -   Type safety is critical for handling media properties and configuration objects.
-   **Styling**: **TailwindCSS**
    -   Rapid UI development, consistent design system.
-   **Animation & Rendering**: **Custom HTML5 Canvas Loop**
    -   *Implementation*: A custom `renderLoop.ts` handles the `requestAnimationFrame` cycle.
    -   *State Separation*: Rendering logic is pure and separated from React state (`useStore`).
    -   *Tweening*: Custom easing functions (`easings.ts`) support `Smooth` (Expo), `Elastic`, and `Bounce` curves.
    -   *Particles*: Advanced particle system supporting Gravity, Rotation, and Custom Images (via `ctx.drawImage` with rotation transforms).
-   **Video Export**: **FFmpeg (Desktop)** / **MediaRecorder API (Web)**
    -   *Why*: Electron provides access to a packaged FFmpeg binary, enabling high-quality lossless rendering with alpha transparency.
    -   *Implementation (Desktop)*: The app renders frames offline to a canvas, generates PNG buffers, and feeds them frame-by-frame via stdin (`image2pipe`) into a spawned `ffmpeg` process.
    -   *Implementation (Web)*: Falls back to the browser's native `MediaRecorder` API.
    -   *Formats*: 
        -   **MOV (Default)**: Apple ProRes 4444 (`prores_ks`, `-profile:v 4444`, `yuva444p10le` pixel format) for lossless transparency, perfect for professional video editors and OBS.
        -   **WebM**: VP9 (`libvpx-vp9`, `yuva420p` pixel format) for web-compatible alpha transparency.
-   **Desktop App**: **Electron**
    -   Wraps the web app for standalone executable generation.
    -   Uses `electron-builder` for packaging.
-   **Updates**: **electron-updater**, wrapped by `electron/updater/service.ts`
    -   The main process owns the update state. The renderer shows it and sends clicks.
    -   Order of an update: check the signature of `latest.yml`, download, compare the installer's hash, wait for a running export, save the design, quit, install, reopen.
    -   Partial downloads: `electron-updater` rebuilds the new installer from the copy that the last setup left in its cache. It falls back to the full download on any mismatch. `electron/installer.nsh` keeps that cache clean.
    -   `electron/updater/backend.ts` is the only file that touches `electron-updater`, so tests never download anything.

## Project Structure
```text
electron/          # Electron main process source
│   ├── main.ts        # Main entry point
│   ├── preload.ts     # Preload script (if needed)
│   ├── exportTracker.ts # Tells the updater when an export is running
│   ├── updater/       # One-click updates: check, signature, download, install, relaunch
│   └── tsconfig.json  # TypeScript config for main process
src/
├── components/        
│   └── ui/            # Reusable, styled UI atoms (Button, Input, Slider, Section)
├── features/
│   ├── editor/        # The main editor workspace
│   │   ├── CanvasPreview.tsx  # The visual preview
│   │   ├── Controls.tsx       # Sidebar controls (uses ui/ components)
│   ├── updates/       # Update banner
│   ├── generator/     # Logic for rendering and exporting video
│   │   ├── renderLoop.ts      # Pure function handling frame rendering
│   │   ├── exporter.ts        # MediaRecorder logic
│   └── store/
│       └── useStore.ts    # Global Zustand state
├── assets/            # Static assets
├── hooks/             # Custom React hooks (useCanvasRender, useVideoExport)
├── utils/             # Helper functions (easings.ts)
├── types/             # Shared TypeScript interfaces
├── App.tsx            # Main entry point
└── main.tsx
```

## Naming Conventions
-   **Components**: PascalCase (e.g., `CanvasPreview.tsx`, `Slider.tsx`).
-   **Functions/Variables**: camelCase (e.g., `startRecording`, `renderFrame`).
-   **Constants**: UPPER_SNAKE_CASE (e.g., `DEFAULT_DURATION`).
-   **CSS Classes**: Standard Tailwind utility classes.

## Code Quality Rules
-   **Strict Typing**: Avoid `any`. Use specific interfaces for props and state.
-   **Component Purity**: 
    -   UI components (Controls) strictly handle user input and update store.
    -   Rendering logic (renderLoop) strictly draws based on passed state, with no side effects.
-   **Performance**: Minimize React re-renders. Canvas updates happen outside the React render cycle via refs where possible.
