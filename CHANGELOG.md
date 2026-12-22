# Changelog

The release workflow publishes the section that matches the tag as the release notes.

## 1.2.1

**On 1.2.0?** Choose **Update and restart** in the app. **On 1.1 or 1.0?** Download `CTA-Video-Generator-Setup-1.2.1.exe` below and run it once.

### Changed
- **Smaller updates.** An update downloads only the parts that changed. In our test, a release that changed only the version number took about 1 MB instead of 118 MB. A new Electron version changes more. Version 1.2.0 still downloads the whole installer, so this starts one update later.
- For this, the app keeps its last installer on disk, which takes up to about 240 MB. Uninstalling the app removes it.
- The installer itself grows from 109 MB to 118 MB, because each file is now compressed on its own.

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
