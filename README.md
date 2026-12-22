# CTA Video Generator

> [!CAUTION]
> **Vibe Coded Project**
> This project was "vibe coded" (generated via AI assistance) and will **not be maintained**.

A desktop and web-based tool for streamers to create professional "Call to Action" (CTA) videos for their broadcasts. Export transparent videos directly, with native QuickTime MOV (Apple ProRes 4444) support by default, or WebM.

## Demo

![Example Video](resources/exampleVideo.gif)

## Features

-   **Professional Quality**: Premium, modern design with smooth animations.
-   **One-Click Updates**: The Windows app tells you about a new version and installs it for you.
-   **Transparent Export**: Generates transparent `.mov` (ProRes 4444, default on desktop) or `.webm` files with alpha channel, perfect for OBS, Streamlabs, Premiere Pro, and DaVinci Resolve.
-   **Fully Customizable**:
    -   **Format**: Support for Landscape (16:9) and Portrait (9:16).
    -   **Branding**: Upload your channel logo and customize text/colors.
    -   **Animation**: Choose from "Smooth", "Elastic", or "Bounce" easing curves.
    -   **Particles**: Add gravity-defying confetti or custom image particles.
-   **Privacy Focused**: All processing happens client-side.

![UI](resources/portrait.png)

## Installation

### For Users (Windows)
1.  Go to the [`Releases`](https://github.com/Istalry/CallToActionVideo/releases) page on GitHub (Right sidebar).
2.  Download `CTA-Video-Generator-Setup-<version>.exe` from the latest release.
3.  Run it. The app installs for your user account, without administrator rights, then opens.

Windows may show "Windows protected your PC", because the installer has no paid code-signing certificate. Choose **More info**, then **Run anyway**.

**Using version 1.0 or 1.1?** Those versions came as a zip file and cannot update themselves. Install the latest version by hand once, then delete the old folder. Your saved `cta-config.json` files still work.

### Updates
The app looks for a new version when it starts, then once a day. When it finds one, a banner offers three choices:

-   **Update and restart**: downloads the version, installs it, then reopens the app with your current design. The app stays closed for about a minute.
-   **Later**: hides the banner until you next start the app.
-   **View release**: opens the release notes in your browser.

An update never interrupts an export: it waits until the export finishes. The app also refuses any release that is not signed with this project's key.

An update downloads only the parts that changed. For this, the app keeps its last installer in `%LOCALAPPDATA%\call-to-action-video-updater`, which takes up to about 240 MB. If that copy is missing or damaged, the app downloads the whole installer. Uninstalling the app removes the folder.

Version 1.2.0 always downloads the whole installer, so small downloads start one update later.

A copy that you built or unpacked yourself cannot update itself. Its banner offers only **View release**.

### For Developers
1.  Clone the repository:
    ```bash
    git clone https://github.com/Istalry/CallToActionVideo.git
    cd call-to-action-video
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the development server:
    ```bash
    npm run dev
    ```
4.  (Optional) Build the desktop app:
    ```bash
    npm run electron:build
    ```
5.  Check your changes. CI runs the same commands on every push to `main` and on pull requests:
    ```bash
    npm run lint
    npm test
    npm run build
    ```

## Releasing

Push a `v*` tag to publish a version. Ordinary pushes only run the checks.

1.  Set the new version in `package.json` and `package-lock.json`:
    ```bash
    npm version 1.3.0 --no-git-tag-version
    ```
2.  Add a `## 1.3.0` section to `CHANGELOG.md`. It becomes the release notes.
3.  Commit, push `main` and wait for CI to pass.
4.  Tag that commit and push the tag:
    ```bash
    git tag v1.3.0
    git push origin v1.3.0
    ```

The [release workflow](.github/workflows/release.yml) stops if the tag differs from `package.json`. Otherwise it builds, signs and checks the installer, then publishes it with three more files:

| File | Purpose |
| :--- | :--- |
| `latest.yml` | Names the version, the installer and its hash. |
| `latest.yml.sig` | Proves that this project made `latest.yml`. |
| `<installer>.exe.blockmap` | Lets an update download only the parts that changed. |

**Keep the files of old releases.** The next update also reads the block map of the version it replaces. Never move a published tag: release the next patch version instead.

### Signing key
The `UPDATE_SIGNING_KEY` repository secret holds the private Ed25519 key. The matching public key is in `electron/updater/signature.ts`.

**Keep a backup of the private key.** Without it, installed copies refuse every future update, and each user has to reinstall by hand. To change the key, ship the new public key in a release signed with the old one.

To check downloaded release files, put them in one folder and run `node scripts/verify-release.mjs <folder>`.

### Test an update without a release
Start an installed copy with `--update-feed=http://127.0.0.1:<port>`. The app then reads `latest.yml`, `latest.yml.sig`, the block maps and the installer from that local server. It accepts only loopback addresses and still checks the signature.

## Usage

1.  **Customize**: Use the sidebar to adjust text, colors, and upload your logo.
    -   *Appearance*: Toggle between Landscape/Portrait.
    -   *Animation*: Tweak cursor movement and easing.
    -   *Particles*: Enable confetti for that extra pop.
2.  **Preview**: See changes instantly in the main preview window.
3.  **Export**: Click the "Export Video" button.
    -   Select the export format in the sidebar: **MOV** (default, recommended for lossless alpha quality via Apple ProRes 4444) or **WebM**.
    -   Wait for the rendering process to complete (rendered frame-by-frame for high quality).
    -   Save the file to your desired directory using the save file dialog.
4.  **OBS Setup**:
    -   Add a **Media Source** in OBS.
    -   Select the generated `.mov` or `.webm` file.
    -   Ensure "Loop" is unchecked (usually).
    -   The background will automatically be transparent!

## Tech Stack

-   **Core**: React 19 + TypeScript + Vite
-   **Styling**: TailwindCSS
-   **Rendering**: Custom HTML5 Canvas Loop (for high-performance 2D animation)
-   **Video**: FFmpeg (packaged via `ffmpeg-static` in Electron) for high-performance `.mov` and `.webm` offline rendering. Falls back to standard browser `MediaRecorder` API on the web.
-   **Desktop**: Electron (with custom IPC bridge for frame rendering and file savings)

## License

MIT
