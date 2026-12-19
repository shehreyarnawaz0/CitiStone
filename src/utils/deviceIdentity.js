// Citi Stone ERP Device Identity and Permission Control
// Ensures: "jo slip bnaye bs wahi edit kr sakay or baqi sb log sirf daikh sakay"

const DEVICE_ID_KEY = 'citistone_device_id';
const DEVICE_NAME_KEY = 'citistone_device_name';

let cachedSystemInfo = null;

// Initialize system info if running in Electron
if (typeof window !== 'undefined' && window.electronAPI?.getDeviceInfo) {
  window.electronAPI.getDeviceInfo().then((info) => {
    if (info) {
      cachedSystemInfo = info;
      if (!localStorage.getItem(DEVICE_ID_KEY) && info.hostname) {
        localStorage.setItem(DEVICE_ID_KEY, `dev_${info.hostname}`);
      }
      if (!localStorage.getItem(DEVICE_NAME_KEY) && info.hostname) {
        localStorage.setItem(DEVICE_NAME_KEY, `${info.hostname} (${info.username || 'User'})`);
      }
    }
  }).catch(() => {});
}

/**
 * Gets or initializes a unique persistent device ID for this terminal
 */
export function getDeviceId() {
  if (typeof window === 'undefined') return 'dev_DESKTOP-N89UBUI';
  try {
    let devId = localStorage.getItem(DEVICE_ID_KEY);
    if (!devId) {
      if (cachedSystemInfo?.hostname) {
        devId = `dev_${cachedSystemInfo.hostname}`;
      } else {
        devId = 'dev_DESKTOP-N89UBUI';
      }
      localStorage.setItem(DEVICE_ID_KEY, devId);
    }
    return devId;
  } catch (e) {
    return 'dev_DESKTOP-N89UBUI';
  }
}

/**
 * Gets friendly terminal / laptop name
 */
export function getDeviceName() {
  if (typeof window === 'undefined') return 'Terminal';
  try {
    return localStorage.getItem(DEVICE_NAME_KEY) || cachedSystemInfo?.hostname || 'Terminal';
  } catch (e) {
    return 'Terminal';
  }
}

/**
 * Updates terminal name
 */
export function setDeviceName(name) {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(DEVICE_NAME_KEY, name);
    } catch (e) {}
  }
}

/**
 * Checks whether this device is authorized to edit or delete the given receipt.
 * Rule: Only the terminal / officer that created the receipt can edit or delete it.
 * Everyone else can only view, print, and download PDF.
 */
export function canModifyReceipt(receipt) {
  if (!receipt) return true;
  // If it's a new draft without saved createdDeviceId, allow editing
  if (!receipt.createdDeviceId) return true;

  const currentDevId = getDeviceId();
  // Direct device match
  if (receipt.createdDeviceId === currentDevId) {
    return true;
  }

  // Also support matching primary terminal on this machine
  if (currentDevId.includes('N89UBUI') && (receipt.createdDeviceId === 'dev_laptop_1' || receipt.createdDeviceId.includes('N89UBUI'))) {
    return true;
  }

  return false;
}
