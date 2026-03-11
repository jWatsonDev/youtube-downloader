const urlInput = document.getElementById('url-input')
const qualitySelect = document.getElementById('quality-select')
const folderDisplay = document.getElementById('folder-display')
const chooseFolderBtn = document.getElementById('choose-folder-btn')
const downloadBtn = document.getElementById('download-btn')
const cancelBtn = document.getElementById('cancel-btn')
const openBtn = document.getElementById('open-btn')
const progressSection = document.getElementById('progress-section')
const progressBar = document.getElementById('progress-bar')
const progressText = document.getElementById('progress-text')
const log = document.getElementById('log')

let config = {}
let lastFilePath = null

// --- Init ---
async function init() {
  config = await window.api.getConfig()
  folderDisplay.value = config.downloadFolder || ''
  checkReady()

  window.api.onProgress(({ percent, size, speed, eta }) => {
    progressBar.style.width = `${percent}%`
    progressText.textContent = `${percent.toFixed(1)}%  •  ${size}  •  ${speed}  •  ETA ${eta}`
  })

  window.api.onLog((msg) => {
    appendLog(msg)
  })
}

// --- URL validation ---
function isValidYouTubeUrl(url) {
  try {
    const u = new URL(url)
    return u.hostname.includes('youtube.com') || u.hostname.includes('youtu.be')
  } catch {
    return false
  }
}

function checkReady() {
  downloadBtn.disabled = !(folderDisplay.value && isValidYouTubeUrl(urlInput.value))
}

urlInput.addEventListener('input', checkReady)

// --- Choose folder ---
chooseFolderBtn.addEventListener('click', async () => {
  const folder = await window.api.chooseFolder()
  if (folder) {
    folderDisplay.value = folder
    config.downloadFolder = folder
    await window.api.saveConfig(config)
    checkReady()
  }
})

// --- Download ---
downloadBtn.addEventListener('click', async () => {
  const url = urlInput.value.trim()
  const folder = folderDisplay.value

  if (!isValidYouTubeUrl(url)) {
    appendLog('Invalid YouTube URL.')
    return
  }

  // Reset UI
  lastFilePath = null
  openBtn.style.display = 'none'
  progressSection.style.display = 'block'
  progressBar.style.width = '0%'
  progressText.textContent = 'Starting...'
  log.textContent = ''
  downloadBtn.style.display = 'none'
  cancelBtn.style.display = 'inline-block'
  urlInput.disabled = true
  chooseFolderBtn.disabled = true

  window.api.removeAllListeners()

  window.api.onProgress(({ percent, size, speed, eta }) => {
    progressBar.style.width = `${percent}%`
    progressText.textContent = `${percent.toFixed(1)}%  •  ${size}  •  ${speed}  •  ETA ${eta}`
  })

  window.api.onLog((msg) => appendLog(msg))

  const quality = qualitySelect.value
  const result = await window.api.startDownload({ url, folder, quality })

  // Restore UI
  downloadBtn.style.display = 'inline-block'
  cancelBtn.style.display = 'none'
  urlInput.disabled = false
  chooseFolderBtn.disabled = false

  if (result.success) {
    progressBar.style.width = '100%'
    progressText.textContent = 'Done!'
    appendLog('Download complete.')
    if (result.filePath) {
      lastFilePath = result.filePath
      openBtn.style.display = 'inline-block'
    }
  } else {
    progressText.textContent = 'Error.'
    appendLog(`Error: ${result.error}`)
  }
})

// --- Cancel ---
cancelBtn.addEventListener('click', async () => {
  await window.api.cancelDownload()
  cancelBtn.style.display = 'none'
  downloadBtn.style.display = 'inline-block'
  progressText.textContent = 'Cancelled.'
  urlInput.disabled = false
  chooseFolderBtn.disabled = false
})

// --- Open file ---
openBtn.addEventListener('click', () => {
  if (lastFilePath) window.api.openFile(lastFilePath)
})

// --- Log helper ---
function appendLog(msg) {
  const line = document.createElement('div')
  line.textContent = msg
  log.appendChild(line)
  log.scrollTop = log.scrollHeight
}

init()
