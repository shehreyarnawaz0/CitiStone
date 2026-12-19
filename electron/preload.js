const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Database operations
  loadData: () => ipcRenderer.invoke('db:load'),
  saveData: (data) => ipcRenderer.invoke('db:save', data),
  backupData: () => ipcRenderer.invoke('db:backup'),

  // PDF & Printing
  generateAndSaveReceiptPDF: (receiptHtml, receiptData) =>
    ipcRenderer.invoke('receipt:save-pdf', receiptHtml, receiptData),
  printReceipt: (payload) => ipcRenderer.invoke('receipt:print', payload),
  getPrinters: () => ipcRenderer.invoke('system:get-printers'),

  // System & File Export
  exportCSV: (csvContent, defaultFilename) =>
    ipcRenderer.invoke('system:export-csv', { csvContent, defaultFilename }),
  openPath: (filePath) => ipcRenderer.invoke('system:open-path', filePath),
  showItemInFolder: (filePath) => ipcRenderer.invoke('system:show-in-folder', filePath),
  selectDirectory: () => ipcRenderer.invoke('system:select-directory'),
  getDefaultReceiptsPath: () => ipcRenderer.invoke('system:get-receipts-path'),
  getDeviceInfo: () => ipcRenderer.invoke('system:get-device-info'),

  // Window operations
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),

  // Silent Auto Updater
  onUpdateAvailable: (cb) => ipcRenderer.on('updater:available', (e, d) => cb?.(d)),
  onUpdateDownloaded: (cb) => ipcRenderer.on('updater:downloaded', (e, d) => cb?.(d)),
  restartAndInstall: () => ipcRenderer.send('updater:restart-and-install'),
});
