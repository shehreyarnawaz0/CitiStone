/**
 * Format number as Pakistani Rupee currency
 * e.g., 2500000 -> "PKR 2,500,000"
 */
export function formatPKR(val) {
  if (val === null || val === undefined || isNaN(val)) return 'PKR 0';
  const num = Number(val);
  return 'PKR ' + num.toLocaleString('en-PK');
}

/**
 * Format date string to readable format
 * e.g., "2026-11-05" -> "05 Nov, 2026"
 */
export function formatDate(dateStr) {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

/**
 * Format CNIC with hyphens e.g. 3520112345671 -> 35201-1234567-1
 */
export function formatCNIC(val) {
  if (!val) return '';
  const digits = val.replace(/\D/g, '').substring(0, 13);
  if (digits.length > 12) {
    return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
  } else if (digits.length > 5) {
    return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  }
  return digits;
}

/**
 * Format Phone Number e.g. 03001234567 -> 0300-1234567
 */
export function formatPhone(val) {
  if (!val) return '';
  const clean = val.replace(/[^\d+]/g, '');
  if (clean.startsWith('03') && clean.length === 11) {
    return `${clean.slice(0, 4)}-${clean.slice(4)}`;
  }
  return clean;
}

