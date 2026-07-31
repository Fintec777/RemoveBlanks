# RemoveBlanks

Cross-platform desktop app (Electron) to clean whitespace from pasted/dropped URL text and open links in your default browser.

## Features
- Paste or drag/drop link text.
- Cleans spaces/tabs/newlines inside each detected link token.
- Opens each cleaned URL in your system default browser.
- Adds `https://` if scheme is missing.
- Runs on macOS, Windows, and Linux.
- Adds a system tray/menu bar icon; closing the window hides to tray.
- On macOS, a persistent setting can hide the Dock icon for menu-bar-only operation.

## Run
```bash
npm install
npm start
```

## Build Packages Locally
```bash
npm run dist:mac
npm run dist:win
npm run dist:linux
```

## Build Packages In GitHub Actions
The workflow at `.github/workflows/build-installers.yml` builds:
- macOS package (`zip`)
- Windows installer (`.exe`, NSIS)
- Linux package (`.AppImage`)

## Usage
1. Paste CLI-copied links into the input area, or drop text/files.
2. Click `Open Cleaned URLs`.
3. The app opens valid cleaned links in your default browser.
