# YouTube Downloader

A personal offline YouTube downloader built with Electron + yt-dlp. Paste a URL, pick a quality, and save it as MP4 — no API keys, no cloud, no ads, no nonsense.

Built for situations where you need reliable offline video playback (e.g. showing videos at a men's group where internet may be unreliable).

![App Screenshot](YouTube-Downloader-Icon.png)

---

## Features

- Paste any YouTube URL and download as MP4
- Quality selector: Best available, 1080p, 720p, 480p
- Real-time progress bar with download speed and ETA
- Choose your save folder (remembered between sessions)
- Open the file directly when done
- Dark UI, minimal and clean
- Works on Mac and Windows

---

## Prerequisites

You need two CLI tools installed before using the app:

### yt-dlp
```bash
brew install yt-dlp
```

### ffmpeg (required for audio)
```bash
brew install ffmpeg
```

> Without ffmpeg, YouTube serves video and audio as separate streams. ffmpeg merges them. You'll get silent video without it.

---

## Running from Source

### 1. Clone the repo
```bash
git clone https://github.com/jWatsonDev/youtube-downloader.git
cd youtube-downloader
```

### 2. Install dependencies
```bash
npm install
```

### 3. Start the app
```bash
npm start
```

> On macOS, `npm start` launches the app via the `open` command to ensure proper system permissions for Electron.

---

## Building

### Mac (produces a `.dmg`)
```bash
npm run build:mac
```

Output: `dist/YouTube Downloader-1.0.0-arm64.dmg`

Install by opening the DMG, dragging the app to Applications, and right-clicking → Open the first time (since the app is unsigned).

### Windows (produces an `.exe` installer)
```bash
npm run build:win
```

Output: `dist/YouTube Downloader Setup 1.0.0.exe`

> Windows builds must be run from a Windows machine or a Windows VM. Cross-compiling Mac → Windows is not supported by electron-builder without extra tooling.

---

## App Icon

The icon was generated with an AI image generator and converted to `.icns` for Mac using:

```bash
mkdir icon.iconset

sips -z 16 16     YouTube-Downloader-Icon.png --out icon.iconset/icon_16x16.png
sips -z 32 32     YouTube-Downloader-Icon.png --out icon.iconset/icon_16x16@2x.png
sips -z 32 32     YouTube-Downloader-Icon.png --out icon.iconset/icon_32x32.png
sips -z 64 64     YouTube-Downloader-Icon.png --out icon.iconset/icon_32x32@2x.png
sips -z 128 128   YouTube-Downloader-Icon.png --out icon.iconset/icon_128x128.png
sips -z 256 256   YouTube-Downloader-Icon.png --out icon.iconset/icon_128x128@2x.png
sips -z 256 256   YouTube-Downloader-Icon.png --out icon.iconset/icon_256x256.png
sips -z 512 512   YouTube-Downloader-Icon.png --out icon.iconset/icon_256x256@2x.png
sips -z 512 512   YouTube-Downloader-Icon.png --out icon.iconset/icon_512x512.png
sips -z 1024 1024 YouTube-Downloader-Icon.png --out icon.iconset/icon_512x512@2x.png

iconutil -c icns icon.iconset
```

---

## Project Structure

```
youtube-downloader/
├── main.js          # Electron main process — yt-dlp subprocess, IPC, config, dialogs
├── preload.js       # Secure IPC bridge between main and renderer
├── renderer.js      # UI logic — download flow, progress, log
├── index.html       # Single window UI
├── styles.css       # Dark theme styling
├── package.json     # App config + build settings
├── icon.icns        # macOS app icon
└── YouTube-Downloader-Icon.png  # Source icon (1024x1024)
```

---

## How It Works

1. User pastes a YouTube URL and selects quality
2. App spawns `yt-dlp` as a local subprocess with `--ffmpeg-location` pointing to the detected ffmpeg binary
3. yt-dlp downloads the best video + audio streams separately and merges them into an MP4 via ffmpeg
4. Progress lines from yt-dlp stdout are parsed with a regex and sent to the renderer via Electron IPC
5. On completion, the file path is captured and the "Open File" button is shown

---

## Troubleshooting

**No audio in downloaded video**
Make sure `ffmpeg` is installed: `brew install ffmpeg`

**"yt-dlp not found" error**
Install it: `brew install yt-dlp`

**App won't open on Mac (blocked by Gatekeeper)**
The app is unsigned. Right-click the app → Open → Open anyway. You only need to do this once.

**Download fails or shows an error**
Check the log area in the app. Common causes:
- Private or age-restricted video
- Unsupported URL format
- Outdated yt-dlp (run `brew upgrade yt-dlp`)

---

## Legal Note

This app is for personal offline use only. Only download videos you have the right to download. The developer is not responsible for misuse.
