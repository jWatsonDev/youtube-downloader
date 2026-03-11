const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron')
const { spawn } = require('child_process')
const path = require('path')
const fs = require('fs')

// --- Config (persisted to userData/config.json) ---
function getConfigPath() {
  return path.join(app.getPath('userData'), 'config.json')
}

function loadConfig() {
  try {
    return JSON.parse(fs.readFileSync(getConfigPath(), 'utf8'))
  } catch {
    return { downloadFolder: app.getPath('downloads') }
  }
}

function saveConfig(data) {
  fs.writeFileSync(getConfigPath(), JSON.stringify(data, null, 2))
}

// --- Window ---
let win

function createWindow() {
  win = new BrowserWindow({
    width: 680,
    height: 580,
    resizable: false,
    title: 'YouTube Downloader',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  win.loadFile('index.html')
  win.setMenu(null)
}

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})

// --- IPC: Config ---
ipcMain.handle('get-config', () => loadConfig())

ipcMain.handle('save-config', (_e, data) => {
  saveConfig(data)
})

// --- IPC: Choose folder ---
ipcMain.handle('choose-folder', async () => {
  const result = await dialog.showOpenDialog(win, {
    properties: ['openDirectory'],
    defaultPath: loadConfig().downloadFolder
  })
  if (result.canceled) return null
  return result.filePaths[0]
})

// --- IPC: Open file ---
ipcMain.handle('open-file', (_e, filePath) => {
  shell.openPath(filePath)
})

// --- IPC: Download ---
let ytdlpProcess = null

// Parse yt-dlp progress line:
// [download]  45.3% of 123.45MiB at  1.23MiB/s ETA 00:42
const PROGRESS_RE = /\[download\]\s+([\d.]+)%\s+of\s+(\S+)\s+at\s+(\S+)\s+ETA\s+(\S+)/

ipcMain.handle('start-download', async (_e, { url, folder, quality }) => {
  // Find yt-dlp — try PATH, then common Homebrew locations
  const ytdlpCmd = findYtDlp()
  if (!ytdlpCmd) {
    return { error: 'yt-dlp not found. Install it with: brew install yt-dlp' }
  }

  return new Promise((resolve) => {
    const outputTemplate = path.join(folder, '%(title)s.%(ext)s')
    const formatStr = quality === 'best'
      ? 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]'
      : `bestvideo[height<=${quality}][ext=mp4]+bestaudio[ext=m4a]/best[height<=${quality}][ext=mp4]`

    const ffmpegPath = findFfmpeg()
    const args = [
      '-f', formatStr,
      '--merge-output-format', 'mp4',
      '--newline',
      '-o', outputTemplate,
      '--print', 'after_move:filepath',
      ...(ffmpegPath ? ['--ffmpeg-location', ffmpegPath] : []),
      url
    ]

    ytdlpProcess = spawn(ytdlpCmd, args)
    let lastFilePath = null
    let errorOutput = ''

    ytdlpProcess.stdout.on('data', (data) => {
      const lines = data.toString().split('\n')
      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed) continue

        const match = trimmed.match(PROGRESS_RE)
        if (match) {
          win.webContents.send('download-progress', {
            percent: parseFloat(match[1]),
            size: match[2],
            speed: match[3],
            eta: match[4]
          })
        } else if (trimmed.startsWith('[download] Destination:')) {
          // track in-progress filename
          lastFilePath = trimmed.replace('[download] Destination:', '').trim()
          win.webContents.send('download-log', trimmed)
        } else if (!trimmed.startsWith('[download]') && fs.existsSync(trimmed)) {
          // --print after_move:filepath gives us final path
          lastFilePath = trimmed
        } else {
          win.webContents.send('download-log', trimmed)
        }
      }
    })

    ytdlpProcess.stderr.on('data', (data) => {
      const text = data.toString().trim()
      errorOutput += text + '\n'
      win.webContents.send('download-log', text)
    })

    ytdlpProcess.on('close', (code) => {
      ytdlpProcess = null
      if (code === 0) {
        resolve({ success: true, filePath: lastFilePath })
      } else if (code === null) {
        resolve({ error: 'Download cancelled.' })
      } else {
        resolve({ error: errorOutput || `yt-dlp exited with code ${code}` })
      }
    })
  })
})

ipcMain.handle('cancel-download', () => {
  if (ytdlpProcess) {
    ytdlpProcess.kill()
    ytdlpProcess = null
  }
})

// --- Helpers ---
function findFfmpeg() {
  const candidates = [
    '/opt/homebrew/bin/ffmpeg',   // Apple Silicon Mac
    '/usr/local/bin/ffmpeg',       // Intel Mac
    '/usr/bin/ffmpeg',
    'ffmpeg'
  ]
  const { execSync } = require('child_process')
  for (const cmd of candidates) {
    try {
      execSync(`"${cmd}" -version`, { stdio: 'ignore' })
      return cmd
    } catch {
      continue
    }
  }
  return null
}

function findYtDlp() {
  const candidates = [
    'yt-dlp',
    '/opt/homebrew/bin/yt-dlp',   // Apple Silicon Mac
    '/usr/local/bin/yt-dlp',       // Intel Mac
    '/usr/bin/yt-dlp',
    'C:\\yt-dlp\\yt-dlp.exe'
  ]
  for (const cmd of candidates) {
    try {
      const { execSync } = require('child_process')
      execSync(`"${cmd}" --version`, { stdio: 'ignore' })
      return cmd
    } catch {
      continue
    }
  }
  return null
}
