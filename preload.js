const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('api', {
  getConfig: () => ipcRenderer.invoke('get-config'),
  saveConfig: (data) => ipcRenderer.invoke('save-config', data),
  chooseFolder: () => ipcRenderer.invoke('choose-folder'),
  startDownload: (opts) => ipcRenderer.invoke('start-download', opts),
  cancelDownload: () => ipcRenderer.invoke('cancel-download'),
  openFile: (filePath) => ipcRenderer.invoke('open-file', filePath),

  onProgress: (cb) => ipcRenderer.on('download-progress', (_e, data) => cb(data)),
  onLog: (cb) => ipcRenderer.on('download-log', (_e, msg) => cb(msg)),

  removeAllListeners: () => {
    ipcRenderer.removeAllListeners('download-progress')
    ipcRenderer.removeAllListeners('download-log')
  }
})
