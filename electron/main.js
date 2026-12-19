const { app, BrowserWindow, ipcMain, shell, dialog, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

// Ensure Windows taskbar groups windows properly and displays the Citi Stone application icon
if (process.platform === 'win32') {
  app.setAppUserModelId('com.citistone.erp');
}

let autoUpdater = null;
try {
  autoUpdater = require('electron-updater').autoUpdater;
} catch (e) {
  console.warn('electron-updater not loaded in this environment:', e.message);
}

let mainWindow;

// Paths
const userDataPath = app.getPath('userData');
const dbFilePath = path.join(userDataPath, 'citistone_database.json');
const defaultReceiptsDir = path.join(app.getPath('documents'), 'CitiStone_Receipts');
const defaultBackupDir = path.join(defaultReceiptsDir, 'Backups');

if (!fs.existsSync(defaultReceiptsDir)) {
  try {
    fs.mkdirSync(defaultReceiptsDir, { recursive: true });
  } catch (err) {
    console.error('Failed to create receipts dir:', err);
  }
}

if (!fs.existsSync(defaultBackupDir)) {
  try {
    fs.mkdirSync(defaultBackupDir, { recursive: true });
  } catch (err) {
    console.error('Failed to create backup dir:', err);
  }
}

// Clean Default Data (Zero demo entries, 2 exact office locations, verified contacts)
const defaultData = {
  settings: {
    companyName: 'CITI STONE',
    subTitle: 'PROPERTIES & CONSTRUCTION',
    office1: 'Etihad Town Phase II, Main Boulevard, Citi Stone',
    office2: '34-E Commercial Plaza, Etihad Town Phase 1, 3rd Floor, Citi Stone',
    phone1: '0309-0009200',
    phone2: '0317-9993990',
    phone3: '0304-4568287',
    email: 'info@citistonepk.com',
    website: 'www.citistonepk.com',
    receiptPrefix: 'CSP-',
    receiptFolder: defaultReceiptsDir,
    terms: '1. All payments are subject to realization of cheque / bank clearance.\n2. This is a computer generated receipt and serves as valid proof of payment.\n3. Keep this receipt safe for future adjustment and file record.\n4. Possession / Transfer is subject to full clearance of outstanding dues.',
  },
  plotInventory: [],
  clients: [],
  receipts: [],
};

function loadDatabase() {
  try {
    if (fs.existsSync(dbFilePath)) {
      const raw = fs.readFileSync(dbFilePath, 'utf8');
      const parsed = JSON.parse(raw);
      
      // Remove any lingering expenses
      if (parsed.expenses) {
        delete parsed.expenses;
      }

      return parsed;
    }
  } catch (err) {
    console.error('Error loading database, initializing defaults:', err);
  }
  saveDatabase(defaultData);
  return defaultData;
}

function saveDatabase(data) {
  try {
    if (data && data.expenses) {
      delete data.expenses;
    }
    const jsonStr = JSON.stringify(data);
    const tempPath = dbFilePath + '.tmp';
    fs.writeFileSync(tempPath, jsonStr, 'utf8');
    fs.renameSync(tempPath, dbFilePath);

    // Asynchronous background backup so the main UI thread never blocks or hitches
    setImmediate(() => {
      try {
        if (!fs.existsSync(defaultBackupDir)) {
          fs.mkdirSync(defaultBackupDir, { recursive: true });
        }
        // 1. Always latest offline backup copy
        fs.writeFileSync(path.join(defaultBackupDir, 'citistone_database_backup.json'), jsonStr, 'utf8');

        // 2. Rolling daily backup (one per day so disk doesn't fill up)
        const today = new Date().toISOString().split('T')[0];
        const dailyBackup = path.join(defaultBackupDir, `citistone_backup_${today}.json`);
        if (!fs.existsSync(dailyBackup)) {
          fs.writeFileSync(dailyBackup, jsonStr, 'utf8');
        }
      } catch (bkErr) {
        console.warn('Offline backup save note:', bkErr.message);
      }
    });

    return { success: true };
  } catch (err) {
    console.error('Failed to save database:', err);
    return { success: false, error: err.message };
  }
}

function getAppIcon() {
  const icoPath = path.join(__dirname, '../assets/icon.ico');
  const pngPath = path.join(__dirname, '../assets/icon.png');
  const resourcesIco = path.join(process.resourcesPath || '', 'assets', 'icon.ico');
  const resourcesPng = path.join(process.resourcesPath || '', 'assets', 'icon.png');

  const candidates = [icoPath, resourcesIco, pngPath, resourcesPng];

  for (const c of candidates) {
    if (c && fs.existsSync(c)) {
      try {
        const img = nativeImage.createFromPath(c);
        if (!img.isEmpty()) {
          return { image: img, path: c };
        }
      } catch (e) {
        console.warn('Icon load check:', e.message);
      }
    }
  }
  return null;
}

function createWindow() {
  const iconData = getAppIcon();
  const winIcon = iconData ? iconData.image : path.join(__dirname, '../assets/icon.ico');

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: '#f8fafc',
    icon: winIcon,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false,
    },
    title: 'CITI STONE - Properties & Construction',
    autoHideMenuBar: true,
  });

  if (iconData && iconData.image) {
    mainWindow.setIcon(iconData.image);
  }

  mainWindow.once('ready-to-show', () => {
    if (iconData && iconData.image && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setIcon(iconData.image);
    }
  });

  const isDev = process.env.NODE_ENV !== 'production' && !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173').catch(() => {
      setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.loadURL('http://localhost:5173');
        }
      }, 1500);
    });
  } else {
    // Pure Local Desktop Application (Fast, Offline-First, Secure)
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  // Setup Silent Auto Updater if available and in production
  if (autoUpdater && app.isPackaged) {
    try {
      autoUpdater.autoDownload = true;
      autoUpdater.autoInstallOnAppQuit = true;
      autoUpdater.setFeedURL({
        provider: 'github',
        owner: 'shehreyarnawaz0',
        repo: 'CitiStone',
        private: false,
      });

      autoUpdater.on('update-available', (info) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('updater:available', info);
        }
      });

      autoUpdater.on('update-downloaded', (info) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('updater:downloaded', info);
        }
      });

      autoUpdater.on('error', (err) => {
        console.warn('Silent auto-updater status:', err.message);
      });

      // Check for updates 25 seconds after launch (avoids startup resource contention)
      setTimeout(() => {
        autoUpdater.checkForUpdatesAndNotify().catch(() => {});
      }, 25000);

      // Periodically check every 2 hours
      setInterval(() => {
        autoUpdater.checkForUpdatesAndNotify().catch(() => {});
      }, 2 * 60 * 60 * 1000);
    } catch (uErr) {
      console.warn('Auto updater initialization:', uErr.message);
    }
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

ipcMain.on('updater:restart-and-install', () => {
  if (autoUpdater) {
    autoUpdater.quitAndInstall();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Window IPC
ipcMain.on('window:minimize', () => mainWindow?.minimize());
ipcMain.on('window:maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow?.maximize();
  }
});
ipcMain.on('window:close', () => mainWindow?.close());

// Database IPC
ipcMain.handle('db:load', async () => {
  return loadDatabase();
});

ipcMain.handle('db:save', async (event, data) => {
  return saveDatabase(data);
});

ipcMain.handle('db:backup', async () => {
  try {
    const data = loadDatabase();
    const dateStr = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.join(userDataPath, 'backups');
    if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
    const backupPath = path.join(backupDir, `citistone_backup_${dateStr}.json`);
    fs.writeFileSync(backupPath, JSON.stringify(data, null, 2), 'utf8');
    return { success: true, backupPath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// System Printers Detection
ipcMain.handle('system:get-printers', async () => {
  try {
    let targetWin = mainWindow;
    if (!targetWin || targetWin.isDestroyed()) {
      const wins = BrowserWindow.getAllWindows();
      if (wins.length > 0) targetWin = wins[0];
    }
    if (targetWin && !targetWin.isDestroyed()) {
      const printers = await targetWin.webContents.getPrintersAsync();
      return printers || [];
    }
    return [];
  } catch (err) {
    console.error('Failed to get printers:', err);
    return [];
  }
});

// PDF Generation & Saving - Strict Single Page Fit
ipcMain.handle('receipt:save-pdf', async (event, receiptHtml, receiptMeta) => {
  let printWin = null;
  try {
    const targetFolder = receiptMeta?.receiptFolder || defaultReceiptsDir;
    if (!fs.existsSync(targetFolder)) {
      fs.mkdirSync(targetFolder, { recursive: true });
    }

    const safeClientName = (receiptMeta?.clientName || 'Client')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .substring(0, 30);
    const safeReceiptNo = (receiptMeta?.receiptNumber || 'CSP')
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const dateStr = (receiptMeta?.date || new Date().toISOString().split('T')[0]);
    const fileName = `Receipt_${safeReceiptNo}_${safeClientName}_${dateStr}.pdf`;
    const fullPdfPath = path.join(targetFolder, fileName);

    printWin = new BrowserWindow({
      show: false,
      width: 800,
      height: 1130,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
      },
    });

    const fullHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${safeReceiptNo}</title>
        <style>
          @page { 
            size: A4 portrait; 
            margin: 6mm 7mm; 
          }
          * { 
            box-sizing: border-box; 
            -webkit-font-smoothing: antialiased;
            text-rendering: geometricPrecision;
          }
          html, body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            margin: 0; 
            padding: 0; 
            width: 100% !important;
            background: #fff; 
            color: #000; 
            -webkit-print-color-adjust: exact !important; 
            print-color-adjust: exact !important; 
          }
          img {
            image-rendering: -webkit-optimize-contrast;
          }
          .full-receipt-container {
            width: 100% !important;
            max-width: 100% !important;
            box-sizing: border-box !important;
            page-break-inside: avoid !important;
            page-break-after: avoid !important;
          }
          .single-slip-block {
            page-break-inside: avoid !important;
          }
        </style>
      </head>
      <body>
        ${receiptHtml}
      </body>
      </html>
    `;

    await printWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(fullHtml)}`);

    const pdfBuffer = await printWin.webContents.printToPDF({
      printBackground: true,
      pageSize: 'A4',
      margins: {
        marginType: 'none',
      },
      preferCSSPageSize: true,
    });

    fs.writeFileSync(fullPdfPath, pdfBuffer);

    return {
      success: true,
      filePath: fullPdfPath,
      fileName: fileName,
    };
  } catch (err) {
    console.error('Error generating PDF:', err);
    return {
      success: false,
      error: err.message,
    };
  } finally {
    if (printWin) {
      try {
        printWin.destroy();
      } catch (e) {}
    }
  }
});

// Print Receipt Directly via Printer or System Print Dialog - Strict Single Page Fit
ipcMain.handle('receipt:print', async (event, payload) => {
  let printWin = null;
  try {
    let receiptHtml = '';
    let deviceName = '';
    let silent = false;

    let isColor = true;

    if (typeof payload === 'string') {
      receiptHtml = payload;
    } else if (payload && typeof payload === 'object') {
      receiptHtml = payload.html || '';
      deviceName = payload.deviceName || '';
      silent = Boolean(payload.silent);
      if (payload.color !== undefined) {
        isColor = Boolean(payload.color);
      } else if (payload.printMode === 'bw') {
        isColor = false;
      }
    }

    if (!receiptHtml) {
      return { success: false, error: 'Receipt HTML is empty' };
    }

    const isSilent = silent;

    printWin = new BrowserWindow({
      show: !isSilent,
      width: 960,
      height: 1150,
      center: true,
      title: 'Print Payment Slip - Citi Stone Properties',
      backgroundColor: '#ffffff',
      autoHideMenuBar: true,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
      },
    });

    const fullHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Print Slip - Citi Stone</title>
        <style>
          @page { 
            size: A4 portrait; 
            margin: 6mm 7mm; 
          }
          * { 
            box-sizing: border-box; 
            -webkit-font-smoothing: antialiased;
            text-rendering: geometricPrecision;
          }
          html, body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            margin: 0; 
            padding: 0; 
            width: 100% !important;
            background: #fff; 
            color: #000; 
            -webkit-print-color-adjust: exact !important; 
            print-color-adjust: exact !important; 
          }
          img {
            image-rendering: -webkit-optimize-contrast;
          }
          .full-receipt-container {
            width: 100% !important;
            max-width: 100% !important;
            box-sizing: border-box !important;
            page-break-inside: avoid !important;
            page-break-after: avoid !important;
          }
          .single-slip-block {
            page-break-inside: avoid !important;
          }
        </style>
      </head>
      <body>
        ${receiptHtml}
      </body>
      </html>
    `;

    await printWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(fullHtml)}`);

    // Ensure DOM is fully rendered before triggering print
    await new Promise((resolve) => setTimeout(resolve, 600));

    const printOptions = {
      silent: isSilent,
      printBackground: true,
      pageSize: 'A4',
      margins: { marginType: 'none' },
      color: isColor,
    };

    if (deviceName) {
      printOptions.deviceName = deviceName;
    }

    const printResult = await new Promise((resolve) => {
      printWin.webContents.print(printOptions, (success, failureReason) => {
        if (!success) {
          console.warn('Print response:', failureReason);
          resolve({ success: false, error: failureReason });
        } else {
          resolve({ success: true });
        }
      });
    });

    // Keep window alive buffer so Windows spooler completes data transfer
    setTimeout(() => {
      try {
        if (printWin && !printWin.isDestroyed()) {
          printWin.close();
        }
      } catch (e) {
        // ignore
      }
    }, isSilent ? 7000 : 2000);

    return printResult;
  } catch (err) {
    console.error('Print execution failed:', err);
    if (printWin && !printWin.isDestroyed()) {
      try {
        printWin.close();
      } catch (e) {}
    }
    return { success: false, error: err.message };
  }
});

// System Operations
ipcMain.handle('system:export-csv', async (event, { csvContent, defaultFilename }) => {
  try {
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Export Plot Inventory CSV',
      defaultPath: path.join(app.getPath('downloads'), defaultFilename || 'CitiStone_Plot_Inventory.csv'),
      filters: [
        { name: 'CSV Document (*.csv)', extensions: ['csv'] },
        { name: 'All Files (*.*)', extensions: ['*'] },
      ],
    });

    if (canceled || !filePath) {
      return { success: false, canceled: true };
    }

    fs.writeFileSync(filePath, csvContent, 'utf8');
    return { success: true, filePath };
  } catch (err) {
    console.error('Export CSV error:', err);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('system:open-path', async (event, filePath) => {
  try {
    await shell.openPath(filePath);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('system:show-in-folder', async (event, filePath) => {
  try {
    shell.showItemInFolder(filePath);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('system:select-directory', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory', 'createDirectory'],
  });
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

ipcMain.handle('system:get-receipts-path', () => {
  return defaultReceiptsDir;
});

ipcMain.handle('system:get-device-info', () => {
  const os = require('os');
  return {
    hostname: os.hostname(),
    username: os.userInfo().username,
    platform: process.platform,
  };
});
