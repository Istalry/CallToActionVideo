# Changelog

The release workflow publishes the section that matches the tag as the release notes.

## 1.2.0

**Coming from 1.1 or 1.0? Install this version by hand once.** Download `CTA-Video-Generator-Setup-1.2.0.exe` below and run it. Later versions install from inside the app.

Windows may show "Windows protected your PC", because the installer has no paid code-signing certificate. Choose **More info**, then **Run anyway**.

### Added
- **One-click updates.** A banner appears when a new version exists. **Update and restart** downloads it, installs it and reopens the app with your current design.
- **Signed releases.** The app installs only releases signed with this project's own key.
- **An installer.** It replaces the zip file and needs no administrator rights.

### Changed
- The download is much smaller. Earlier builds were packed into new ones by mistake.

### Fixed
- An export that fails no longer leaves ffmpeg running in the background.
