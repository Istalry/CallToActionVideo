# CTA Video Generator

> [!CAUTION]
> **Vibe Coded Project**
> This project was "vibe coded" (generated via AI assistance) and will **not be maintained**.

A desktop and web-based tool for streamers to create professional "Call to Action" (CTA) videos for their broadcasts. Export transparent videos directly, with native QuickTime MOV (Apple ProRes 4444) support by default, or WebM.

## Demo

![Example Video](resources/exampleVideo.gif)

## Features

-   **Professional Quality**: Premium, modern design with smooth animations.
-   **Zero Install**: Runs entirely in the browser (or as a standalone app).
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
2.  Download the latest `.zip` file.
3.  Extract the contents of the zip file to a folder.
4.  Run the `CTA Video Generator.exe` file.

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
