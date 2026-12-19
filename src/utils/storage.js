// Storage wrapper that uses Electron IPC if available, otherwise localStorage.
// Privacy-first: ONLY company settings and receipt sequence number are persisted.
// Client records, plot inventory, and receipt histories are NOT stored or displayed in the portal.

import { downloadReceiptPDF } from './pdfDownload';

export const isElectron = typeof window !== 'undefined' && !!window.electronAPI;

const SETTINGS_STORAGE_KEY = 'citistone_settings_only';
const LEGACY_STORAGE_KEY = 'citistone_erp_data';

export const DEFAULT_SETTINGS = {
  companyName: 'CITI STONE',
  subTitle: 'PROPERTIES & CONSTRUCTION',
  offices: [
    'Etihad Town Phase II, Main Boulevard, Citi Stone',
    '34-E Commercial Plaza, Etihad Town Phase 1, 3rd Floor, Citi Stone',
  ],
  office1: 'Etihad Town Phase II, Main Boulevard, Citi Stone',
  office2: '34-E Commercial Plaza, Etihad Town Phase 1, 3rd Floor, Citi Stone',
  phone1: '0309-0009200',
  phone2: '0317-9993990',
  phone3: '0304-4568287',
  email: 'info@citistonepk.com',
  website: 'www.citistonepk.com',
  receiptPrefix: 'CSP-',
  receiptFolder: '',
  nextReceiptSeq: 1001,
  terms:
    '1. All payments are subject to realization of cheque / bank clearance.\n2. This is a computer generated receipt and serves as valid proof of payment.\n3. Keep this receipt safe for future adjustment and file record.\n4. Possession / Transfer is subject to full clearance of outstanding dues.',
};

function sanitizeSettingsPayload(raw) {
  const incomingSettings = raw?.settings || {};
  const merged = {
    ...DEFAULT_SETTINGS,
    ...incomingSettings,
  };
  return {
    settings: merged,
    updatedAt: raw?.updatedAt || new Date().toISOString(),
  };
}

export async function fetchAppData() {
  if (isElectron) {
    try {
      const data = await window.electronAPI.loadData();
      if (data?.settings) {
        return sanitizeSettingsPayload(data);
      }
    } catch (err) {
      console.error('Failed to load settings from electron API:', err);
    }
  }

  // Prefer settings-only storage
  try {
    const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (saved) {
      return sanitizeSettingsPayload(JSON.parse(saved));
    }
  } catch (e) {
    console.error(e);
  }

  // One-time migration: carry over company settings only and purge legacy client/inventory records
  try {
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy);
      const clean = sanitizeSettingsPayload({ settings: parsed?.settings });
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(clean));
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      return clean;
    }
  } catch (e) {
    console.error(e);
  }

  return sanitizeSettingsPayload({});
}

export async function saveAppData(data) {
  const cleanPayload = sanitizeSettingsPayload(data);

  if (isElectron) {
    try {
      return await window.electronAPI.saveData({
        settings: cleanPayload.settings,
        plotInventory: [],
        clients: [],
        receipts: [],
        updatedAt: cleanPayload.updatedAt,
      });
    } catch (err) {
      console.error('Failed to save settings to electron API:', err);
    }
  }

  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(cleanPayload));
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

export async function backupDatabase() {
  if (isElectron) {
    return await window.electronAPI.backupData();
  }
  return { success: false, error: 'Backup is available in Desktop App mode' };
}

export async function getSystemPrinters() {
  if (isElectron && window.electronAPI.getPrinters) {
    try {
      const printers = await window.electronAPI.getPrinters();
      return printers || [];
    } catch (err) {
      console.error('Failed to query system printers:', err);
    }
  }
  return [];
}

export async function saveReceiptPDF(htmlContent, meta) {
  if (isElectron) {
    return await window.electronAPI.generateAndSaveReceiptPDF(htmlContent, meta);
  }

  // Web / Mobile PWA: generate a real A4 PDF file and download directly
  return await downloadReceiptPDF(htmlContent, meta);
}

export async function printReceiptDirect(payload) {
  if (isElectron) {
    return await window.electronAPI.printReceipt(payload);
  }

  try {
    const html = typeof payload === 'string' ? payload : (payload?.html || '');
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 300);
    } else {
      window.print();
    }
  } catch (e) {
    console.warn('Browser print fallback:', e);
    window.print();
  }
  return { success: true };
}

export async function exportCSVToFile(csvContent, filename) {
  if (isElectron && window.electronAPI.exportCSV) {
    return await window.electronAPI.exportCSV(csvContent, filename);
  }
  try {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

export async function openPathInSystem(path) {
  if (isElectron && path) {
    return await window.electronAPI.openPath(path);
  }
}

export async function showItemInFolder(path) {
  if (isElectron && path) {
    return await window.electronAPI.showItemInFolder(path);
  }
}

export async function selectDirectoryDialog() {
  if (isElectron) {
    return await window.electronAPI.selectDirectory();
  }
  return null;
}
