import { LOGO_TRANSPARENT_BASE64 } from '../assets/logoBase64';
import { formatPKR, formatDate } from './formatters';

/**
 * Generates professional Full A4 Page Receipt HTML for Citi Stone Properties & Construction.
 * Supports:
 * - Color Mode: Vibrant Citi Stone Royal Blue, emerald received & gold accents.
 * - Black & White Mode: Optimized for HP LaserJet / Monochrome printers with pure black borders,
 *   solid black text, high-contrast table headers, zero faded gray dither, and maximum sharpness.
 */
export function generateFullReceiptHtml(receipt, client, booking, project, settings, options = {}) {
  const isBw = options?.printMode === 'bw' || options?.isMonochrome === true;

  const companyName = settings?.companyName || 'CITI STONE';
  const subTitle = settings?.subTitle || 'PROPERTIES & CONSTRUCTION';

  // Dynamic Office Locations (supports 1, 2, 3, or more offices)
  let officesList = [];
  if (Array.isArray(settings?.offices) && settings.offices.length > 0) {
    officesList = settings.offices.map(o => (typeof o === 'string' ? o : o.address || '').trim()).filter(Boolean);
  } else {
    const defaults = [settings?.office1, settings?.office2, settings?.office3, settings?.office4]
      .map(o => (o || '').trim())
      .filter(Boolean);
    officesList = defaults.length > 0 ? defaults : [
      'Etihad Town Phase II, Main Boulevard, Citi Stone',
      '34-E Commercial Plaza, Etihad Town Phase 1, 3rd Floor, Citi Stone'
    ];
  }

  // Contact Numbers (supports 1, 2, or 3 numbers dynamically)
  const phoneList = [settings?.phone1, settings?.phone2, settings?.phone3]
    .map((p) => (p || '').trim())
    .filter(Boolean);
  const phones = phoneList.length > 0 ? phoneList.join(' | ') : '0309-0009200';
  const email = (settings?.email || 'info@citistonepk.com').trim();
  const website = (settings?.website || 'www.citistonepk.com').trim();

  let totalDealAmount = Number(receipt?.totalAmount || receipt?.totalPrice || 0);
  const additionalSum = (receipt?.additionalPayments || []).reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const otherChargesSum = (receipt?.otherCharges || []).reduce((s, it) => s + (Number(it.amount) || 0), 0);
  const breakdownSum = (Number(receipt?.downPayment) || 0) + 
                       (Number(receipt?.ownAmount) || 0) + 
                       (Number(receipt?.commissionAmount) || 0) + 
                       (Number(receipt?.transferCharges || receipt?.transferFee) || 0) + 
                       otherChargesSum;

  if (additionalSum > 0 && breakdownSum > 0 && Math.abs(totalDealAmount - breakdownSum) < 1) {
    totalDealAmount = breakdownSum + additionalSum;
  } else if (totalDealAmount <= 0 && (breakdownSum > 0 || additionalSum > 0)) {
    totalDealAmount = breakdownSum + additionalSum;
  }

  const receivedVal = Number(receipt?.receivedAmount || receipt?.amount || 0);
  const remainingVal = receipt?.remainingBalance !== undefined && receipt?.remainingBalance !== null && receipt?.remainingBalance !== ''
    ? (totalDealAmount > 0 && Number(receipt.remainingBalance) === Math.max(0, totalDealAmount - additionalSum - receivedVal)
        ? Math.max(0, totalDealAmount - receivedVal)
        : Number(receipt.remainingBalance))
    : (totalDealAmount > 0 ? Math.max(0, totalDealAmount - receivedVal) : 0);

  const clientName = receipt?.clientName || 'Walk-in Client';
  const fatherName = receipt?.clientFatherName || '-';
  const cnic = receipt?.clientCnic || '-';
  const phone = receipt?.clientPhone || '-';
  const clientEmail = receipt?.clientEmail || '';
  const clientAddress = receipt?.clientAddress || '';

  const phase = receipt?.phase || 'Etihad Town Phase I';
  const plotNumber = receipt?.unitNumber || receipt?.plotNumber || '';
  const plotBlock = receipt?.block || '';
  const plotCategory = receipt?.category || (receipt?.unitType ? receipt.unitType.replace(' Plot', '') : 'Residential');
  const plotSize = receipt?.size || '';

  // Cashier Name
  let receivedBy = receipt?.receivedBy || 'Imran Khan';
  if (receivedBy === 'Umer Imran Khan') receivedBy = 'Imran Khan';

  // Visual Theme Styling (Adaptive Color vs High-Contrast B&W)
  const theme = {
    primary: isBw ? '#000000' : '#0d5cb6',
    borderOuter: isBw ? '2.5px solid #000000' : '2.5px solid #0d5cb6',
    borderHeader: isBw ? '2.5px solid #000000' : '2.5px solid #0d5cb6',
    borderCard: isBw ? '1.5px solid #000000' : '1.5px solid #cbd5e1',
    borderSection: isBw ? '1.5px solid #000000' : '1.5px solid #94a3b8',
    borderCell: isBw ? '1.5px solid #000000' : '1px solid #cbd5e1',
    borderDashed: isBw ? '1.5px dashed #000000' : '1.5px dashed #0d5cb6',
    metaBg: isBw ? '#ffffff' : '#f0f7ff',
    metaBorder: isBw ? '1.5px solid #000000' : '1.5px solid #b9d5f9',
    cardBg: isBw ? '#ffffff' : '#fafafa',
    badgeBg: isBw ? '#000000' : '#0d5cb6',
    badgeText: '#ffffff',
    tableHeaderBg: isBw ? '#000000' : '#0d5cb6',
    tableHeaderBorder: isBw ? '1.5px solid #000000' : '1px solid #0d5cb6',
    tableHeaderColor: '#ffffff',
    summaryBg: isBw ? '#ffffff' : '#f8fafc',
    summaryBorder: isBw ? '2px solid #000000' : '2px solid #cbd5e1',
    labelColor: isBw ? '#111827' : '#334155', // Never use faint gray so B&W laser is razor sharp
    valueColor: isBw ? '#000000' : '#0f172a',
    receivedColor: isBw ? '#000000' : '#16a34a',
    remainingColor: isBw ? '#000000' : '#dc2626',
    totalColor: isBw ? '#000000' : '#0f172a',
    logoFilter: isBw ? 'filter: grayscale(100%) contrast(150%);' : '',
  };

  // Payment Breakdown Rows
  let itemsHtml = '';
  if (receipt?.paymentItems && receipt.paymentItems.length > 0) {
    itemsHtml = receipt.paymentItems.map((item) => `
      <tr>
        <td style="padding: 7px 10px; border: ${theme.borderCell}; font-weight: 700; color: ${theme.valueColor}; font-size: 11px;">
          ${item.name || item.label || 'Payment Head'}
          ${item.editedDate ? `
            <div style="font-size: 8.5px; color: ${isBw ? '#000000' : '#0d5cb6'}; margin-top: 2px; font-weight: 700;">
              Added: ${formatDate(item.addedDate || receipt.date)} • Edited: ${formatDate(item.editedDate)}
            </div>
          ` : (item.isAdditional && item.addedDate ? `
            <div style="font-size: 8.5px; color: ${isBw ? '#000000' : '#059669'}; margin-top: 2px; font-weight: 700;">
              Added on: ${formatDate(item.addedDate)}
            </div>
          ` : '')}
        </td>
        <td style="padding: 7px 10px; border: ${theme.borderCell}; color: ${theme.labelColor}; font-size: 11px; font-weight: 600;">
          ${item.paymentMode || receipt.paymentMode || 'Cash'}
        </td>
        <td style="padding: 7px 10px; border: ${theme.borderCell}; font-family: monospace; color: ${theme.labelColor}; font-size: 11px; font-weight: 600;">
          ${item.chequeOrRefNo || receipt.chequeOrRefNo || '-'}
          ${(item.bankName || receipt.bankName) ? `<span style="font-size: 9.5px; color: ${theme.labelColor}; font-family: sans-serif;"> (${item.bankName || receipt.bankName})</span>` : ''}
        </td>
        <td style="padding: 7px 10px; border: ${theme.borderCell}; text-align: right; font-weight: 900; color: ${theme.primary}; font-size: 12px; font-family: monospace;">
          ${formatPKR(item.amount)}
        </td>
      </tr>
    `).join('');

    itemsHtml += `
      <tr style="background: ${isBw ? '#ffffff' : '#f8fafc'}; font-weight: 800;">
        <td colspan="3" style="padding: 8px 10px; border: ${theme.borderCell}; text-align: right; font-size: 11px; text-transform: uppercase; color: ${theme.labelColor};">
          Total Deal Amount:
        </td>
        <td style="padding: 8px 10px; border: ${theme.borderCell}; text-align: right; font-weight: 900; color: ${theme.totalColor}; font-size: 13px; font-family: monospace;">
          ${formatPKR(totalDealAmount)}
        </td>
      </tr>
      <tr style="background: ${isBw ? '#ffffff' : '#f0fdf4'}; font-weight: 800;">
        <td colspan="3" style="padding: 8px 10px; border: ${theme.borderCell}; text-align: right; font-size: 11px; text-transform: uppercase; color: ${isBw ? '#000000' : '#166534'};">
          Received Amount:
        </td>
        <td style="padding: 8px 10px; border: ${theme.borderCell}; text-align: right; font-weight: 900; color: ${theme.receivedColor}; font-size: 13.5px; font-family: monospace;">
          ${formatPKR(receivedVal)}
        </td>
      </tr>
      ${remainingVal > 0 ? `
      <tr style="background: ${isBw ? '#ffffff' : '#fef2f2'}; font-weight: 800;">
        <td colspan="3" style="padding: 7px 10px; border: ${theme.borderCell}; text-align: right; font-size: 10.5px; text-transform: uppercase; color: ${isBw ? '#000000' : '#991b1b'};">
          Remaining Balance:
        </td>
        <td style="padding: 7px 10px; border: ${theme.borderCell}; text-align: right; font-weight: 900; color: ${theme.remainingColor}; font-size: 12.5px; font-family: monospace;">
          ${formatPKR(remainingVal)}
        </td>
      </tr>
      ` : ''}
    `;
  } else {
    itemsHtml = `
      <tr>
        <td style="padding: 8px 10px; border: ${theme.borderCell}; font-weight: 700; font-size: 11.5px; color: ${theme.valueColor};">
          ${receipt?.paymentFor || 'Payment'}
          ${receipt?.editedDate ? `
            <div style="font-size: 8.5px; color: ${isBw ? '#000000' : '#0d5cb6'}; margin-top: 2px; font-weight: 700;">
              Added: ${formatDate(receipt?.date)} • Edited: ${formatDate(receipt.editedDate)}
            </div>
          ` : ''}
        </td>
        <td style="padding: 8px 10px; border: ${theme.borderCell}; font-size: 11px; color: ${theme.labelColor}; font-weight: 600;">${receipt.paymentMode || 'Cash'}</td>
        <td style="padding: 8px 10px; border: ${theme.borderCell}; font-family: monospace; font-size: 11px; color: ${theme.labelColor}; font-weight: 600;">
          ${receipt.chequeOrRefNo || '-'}
          ${receipt.bankName ? `<span style="font-size: 9.5px; color: ${theme.labelColor}; font-family: sans-serif;"> (${receipt.bankName})</span>` : ''}
        </td>
        <td style="padding: 8px 10px; border: ${theme.borderCell}; text-align: right; font-weight: 900; color: ${theme.primary}; font-size: 13px; font-family: monospace;">
          ${formatPKR(receivedVal)}
        </td>
      </tr>
    `;
  }

  return `
    <style>
      @page { 
        size: A4 portrait; 
        margin: 6mm 7mm; 
      }
      @media print {
        html, body { 
          width: 100% !important; 
          height: 100% !important; 
          margin: 0 !important; 
          padding: 0 !important; 
          background: #ffffff !important; 
          -webkit-print-color-adjust: exact !important; 
          print-color-adjust: exact !important; 
        }
        .full-receipt-container { 
          width: 100% !important; 
          max-width: 100% !important; 
          min-height: 278mm !important; 
          height: auto !important;
          margin: 0 auto !important; 
          box-sizing: border-box !important; 
          page-break-inside: avoid !important; 
          page-break-after: avoid !important; 
        }
      }
    </style>
    <div class="full-receipt-container ${isBw ? 'print-mode-bw' : 'print-mode-color'}" style="width: 100%; max-width: 100%; min-height: 278mm; height: auto; margin: 0 auto; box-sizing: border-box; background: #ffffff; color: ${theme.valueColor}; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; border: ${theme.borderOuter}; border-radius: 10px; padding: 20px 24px; position: relative; display: flex; flex-direction: column; justify-content: space-between; page-break-inside: avoid !important; page-break-after: avoid !important;">
      
      <!-- Top Section -->
      <div>
        <!-- Main Company Header -->
        <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: ${theme.borderHeader}; padding-bottom: 14px; margin-bottom: 14px; width: 100%; box-sizing: border-box;">
          
          <div style="display: flex; align-items: center; gap: 16px;">
            <div style="width: 74px; height: 74px; display: flex; align-items: center; justify-content: center; shrink: 0;">
              <img src="${LOGO_TRANSPARENT_BASE64}" alt="Citi Stone Logo" style="max-width: 100%; max-height: 100%; object-fit: contain; ${theme.logoFilter}" />
            </div>
            <div>
              <div style="display: flex; align-items: baseline; gap: 10px;">
                <h1 style="margin: 0; font-size: 26px; font-weight: 900; color: ${theme.primary}; letter-spacing: 0.5px; line-height: 1.1;">
                  ${companyName}
                </h1>
                <span style="font-size: 11.5px; font-weight: 800; color: ${theme.labelColor}; letter-spacing: 2px; text-transform: uppercase;">
                  ${subTitle}
                </span>
              </div>
              <div style="font-size: 10px; color: ${theme.labelColor}; margin-top: 5px; line-height: 1.55; font-weight: 600;">
                ${officesList.map((addr, idx) => `
                  <div>📍 <strong>Office ${idx + 1}:</strong> ${addr}</div>
                `).join('')}
                <div style="margin-top: 3px;">
                  <span>📞 <strong>Ph:</strong> ${phones}</span>
                  ${email ? `&nbsp;&nbsp;|&nbsp;&nbsp; <span>✉️ <strong>Email:</strong> ${email}</span>` : ''}
                </div>
                ${website ? `
                <div style="margin-top: 1.5px;">
                  <span>🌐 <strong>Web:</strong> ${website}</span>
                </div>
                ` : ''}
              </div>
            </div>
          </div>

          <!-- Official Document Badge -->
          <div style="text-align: right; shrink: 0;">
            <div style="background: ${theme.badgeBg}; color: ${theme.badgeText}; font-size: 11px; font-weight: 900; padding: 5px 14px; border-radius: 4px; letter-spacing: 1px; text-transform: uppercase; display: inline-block; border: ${theme.borderCard};">
              OFFICIAL PAYMENT RECEIPT
            </div>
            <div style="font-size: 9px; color: ${theme.labelColor}; margin-top: 4px; font-weight: 700;">
              Customer Record Copy
            </div>
          </div>

        </div>

        <!-- Receipt Meta Bar (Receipt No, Date, Phase) -->
        <div style="display: flex; justify-content: space-between; align-items: center; background: ${theme.metaBg}; padding: 9px 16px; border-radius: 6px; margin-bottom: 14px; border: ${theme.metaBorder}; font-size: 12px; width: 100%; box-sizing: border-box;">
          <div>
            <span style="color: ${theme.labelColor}; font-weight: 700;">Receipt Number:</span> 
            <span style="color: ${theme.primary}; font-size: 16px; font-family: monospace; font-weight: 900; margin-left: 4px;">${receipt.receiptNumber}</span>
          </div>
          <div>
            <span style="color: ${theme.labelColor}; font-weight: 700;">Date:</span> 
            <span style="font-weight: 800; color: ${theme.valueColor}; margin-left: 4px;">${formatDate(receipt.date)}</span>
          </div>
          <div>
            <span style="color: ${theme.labelColor}; font-weight: 700;">Project / Phase:</span> 
            <span style="color: ${theme.primary}; font-weight: 900; font-size: 13.5px; margin-left: 4px;">${phase}</span>
          </div>
        </div>

        <!-- Particulars Grid (Client Details & Property Details) -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px; font-size: 11.5px; width: 100%; box-sizing: border-box;">
          
          <!-- Client Details Card -->
          <div style="background: ${theme.cardBg}; border: ${theme.borderCard}; border-radius: 6px; padding: 10px 14px; box-sizing: border-box;">
            <div style="font-weight: 800; color: ${theme.primary}; border-bottom: ${theme.borderSection}; padding-bottom: 5px; margin-bottom: 7px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px;">
              Client Particulars
            </div>
            <table style="width: 100%; border-collapse: collapse; font-size: 11.5px; line-height: 1.5; table-layout: fixed;">
              <tr>
                <td style="color: ${theme.labelColor}; width: 90px; padding: 2.5px 0; font-weight: 700;">Client Name:</td>
                <td style="font-weight: 800; color: ${theme.valueColor}; word-break: break-word;">${clientName}</td>
              </tr>
              <tr>
                <td style="color: ${theme.labelColor}; padding: 2.5px 0; font-weight: 700;">S/O, D/O, W/O:</td>
                <td style="color: ${theme.valueColor}; word-break: break-word; font-weight: 600;">${fatherName}</td>
              </tr>
              <tr>
                <td style="color: ${theme.labelColor}; padding: 2.5px 0; font-weight: 700;">CNIC No:</td>
                <td style="color: ${theme.valueColor}; font-family: monospace; font-weight: 800;">${cnic}</td>
              </tr>
              <tr>
                <td style="color: ${theme.labelColor}; padding: 2.5px 0; font-weight: 700;">Contact No:</td>
                <td style="color: ${theme.valueColor}; word-break: break-word; font-weight: 600;">${phone} ${clientEmail ? `<span style="color:${theme.labelColor}; font-size: 10px;">(${clientEmail})</span>` : ''}</td>
              </tr>
              ${clientAddress ? `
              <tr>
                <td style="color: ${theme.labelColor}; padding: 2.5px 0; font-weight: 700;">Address:</td>
                <td style="color: ${theme.valueColor}; word-break: break-word; font-size: 10.5px; font-weight: 600;">${clientAddress}</td>
              </tr>
              ` : ''}
            </table>
          </div>

          <!-- Plot & Property Details Card -->
          <div style="background: ${theme.cardBg}; border: ${theme.borderCard}; border-radius: 6px; padding: 10px 14px; box-sizing: border-box;">
            <div style="font-weight: 800; color: ${theme.primary}; border-bottom: ${theme.borderSection}; padding-bottom: 5px; margin-bottom: 7px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px;">
              Property & Unit Particulars
            </div>
            <table style="width: 100%; border-collapse: collapse; font-size: 11.5px; line-height: 1.5; table-layout: fixed;">
              <tr>
                <td style="color: ${theme.labelColor}; width: 90px; padding: 2.5px 0; font-weight: 700;">Phase:</td>
                <td style="font-weight: 800; color: ${theme.primary}; word-break: break-word;">${phase}</td>
              </tr>
              <tr>
                <td style="color: ${theme.labelColor}; padding: 2.5px 0; font-weight: 700;">Plot #:</td>
                <td style="font-weight: 800; color: ${theme.valueColor}; word-break: break-word;">
                  ${plotNumber ? `${plotNumber} ${plotBlock ? `<span style="color:${theme.primary}; font-weight:900;">(${plotBlock})</span>` : ''}` : (plotBlock ? `<span style="color:${theme.primary}; font-weight:900;">${plotBlock}</span>` : '-')}
                </td>
              </tr>
              <tr>
                <td style="color: ${theme.labelColor}; padding: 2.5px 0; font-weight: 700;">Type & Size:</td>
                <td style="color: ${theme.valueColor}; font-weight: 700;">${plotCategory} Plot ${plotSize ? `• ${plotSize}` : ''}</td>
              </tr>
              <tr>
                <td style="color: ${theme.labelColor}; padding: 2.5px 0; font-weight: 700;">Payment Mode:</td>
                <td style="color: ${theme.valueColor}; font-weight: 700;">${receipt.paymentMode || 'Cash'}</td>
              </tr>
              ${receipt.nextDueDate ? `
                <tr>
                  <td style="color: ${theme.primary}; padding: 2.5px 0; font-weight: 800;">Next Due Date:</td>
                  <td style="color: ${theme.primary}; font-weight: 900; font-size: 12px;">
                    📅 ${formatDate(receipt.nextDueDate)}
                  </td>
                </tr>
              ` : ''}
              ${receipt.notes ? `
                <tr>
                  <td style="color: ${theme.labelColor}; padding: 2.5px 0; font-weight: 700;">Remarks / Notes:</td>
                  <td style="color: ${theme.valueColor}; word-break: break-word; font-size: 10.5px; font-weight: 600;">${receipt.notes}</td>
                </tr>
              ` : ''}
            </table>
          </div>

        </div>

        <!-- Payment Breakdown Table -->
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 11.5px; border: ${theme.borderCard}; table-layout: fixed; box-sizing: border-box;">
          <thead>
            <tr style="background: ${theme.tableHeaderBg}; color: ${theme.tableHeaderColor}; text-align: left;">
              <th style="padding: 8px 12px; border: ${theme.tableHeaderBorder}; font-size: 10.5px; text-transform: uppercase; width: 35%; font-weight: 800;">Payment Purpose / Head</th>
              <th style="padding: 8px 12px; border: ${theme.tableHeaderBorder}; font-size: 10.5px; text-transform: uppercase; width: 20%; font-weight: 800;">Mode</th>
              <th style="padding: 8px 12px; border: ${theme.tableHeaderBorder}; font-size: 10.5px; text-transform: uppercase; width: 25%; font-weight: 800;">Instrument / Bank Ref</th>
              <th style="padding: 8px 12px; border: ${theme.tableHeaderBorder}; text-align: right; font-size: 10.5px; text-transform: uppercase; width: 20%; font-weight: 800;">Amount (PKR)</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>

        <!-- Amount in Words Callout Box -->
        <div style="background: ${theme.summaryBg}; border: ${theme.borderDashed}; padding: 8px 14px; border-radius: 6px; margin-bottom: 14px; font-size: 11.5px; width: 100%; box-sizing: border-box;">
          <span style="font-weight: 800; color: ${theme.primary};">Amount in Words:</span> 
          <span style="font-weight: 700; color: ${theme.valueColor}; font-style: italic; margin-left: 6px;">"${receipt.amountInWords || 'Zero Rupees Only'}"</span>
        </div>

        <!-- Deal Financial Summary Trio -->
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 16px; background: ${theme.summaryBg}; padding: 12px 14px; border-radius: 6px; text-align: center; border: ${theme.summaryBorder}; width: 100%; box-sizing: border-box;">
          <div style="border-right: ${theme.borderSection}; padding: 0 8px;">
            <span style="color: ${theme.labelColor}; text-transform: uppercase; font-size: 9.5px; font-weight: 800; display: block; margin-bottom: 3px;">Total Deal Amount</span>
            <span style="font-weight: 900; color: ${theme.totalColor}; font-size: 17px; font-family: monospace;">${formatPKR(totalDealAmount)}</span>
          </div>
          <div style="border-right: ${theme.borderSection}; padding: 0 8px;">
            <span style="color: ${isBw ? '#000000' : '#166534'}; text-transform: uppercase; font-size: 9.5px; font-weight: 800; display: block; margin-bottom: 3px;">Received Amount</span>
            <span style="font-weight: 900; color: ${theme.receivedColor}; font-size: 19px; font-family: monospace;">${formatPKR(receivedVal)}</span>
          </div>
          <div style="padding: 0 8px;">
            ${receivedVal > totalDealAmount ? `
              <span style="color: ${theme.primary}; text-transform: uppercase; font-size: 10px; font-weight: 900; display: block; margin-bottom: 3px;">Advance / Excess Amount</span>
              <span style="font-weight: 900; color: ${theme.primary}; font-size: 17px; font-family: monospace;">+${formatPKR(receivedVal - totalDealAmount)}</span>
            ` : `
              <span style="color: ${isBw ? '#000000' : (remainingVal > 0 ? '#991b1b' : '#166534')}; text-transform: uppercase; font-size: 9.5px; font-weight: 800; display: block; margin-bottom: 3px;">
                ${remainingVal > 0 ? 'Remaining Balance' : 'Balance Cleared'}
              </span>
              <span style="font-weight: 900; color: ${theme.remainingColor}; font-size: 17px; font-family: monospace;">${formatPKR(remainingVal)}</span>
            `}
          </div>
        </div>
      </div>

      <!-- Bottom Section: Terms, Disclaimers, and Signatures -->
      <div>
        <!-- Terms and Signatures Row -->
        <div style="display: flex; justify-content: space-between; align-items: flex-end; border-top: ${theme.borderSection}; padding-top: 12px; margin-top: 10px; width: 100%; box-sizing: border-box;">
          
          <!-- Detailed Terms & Legal Notice -->
          <div style="font-size: 10px; color: ${theme.valueColor}; width: 62%; line-height: 1.6; font-weight: 600;">
            <strong style="color: ${theme.valueColor}; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px;">Terms & Conditions:</strong><br/>
            1. All cheques, pay orders & online transfers are subject to realization / bank clearance.<br/>
            2. Possession and transfer of the unit are strictly subject to complete clearance of total dues.<br/>
            3. Monthly installments must be cleared by the scheduled due date of each month.<br/>
            4. <strong>This payment slip is an internal account voucher only and is NOT valid in a court of law.</strong>
          </div>

          <!-- Signatures -->
          <div style="display: flex; gap: 20px; text-align: center; shrink: 0;">
            <div style="width: 115px;">
              <div style="height: 42px; border-bottom: ${theme.borderSection};"></div>
              <div style="font-size: 10px; font-weight: 700; color: ${theme.labelColor}; margin-top: 4px;">Customer Signature</div>
            </div>
            <div style="width: 135px;">
              <div style="height: 42px; border-bottom: ${theme.borderSection}; display: flex; align-items: flex-end; justify-content: center;">
                <span style="font-size: 8.5px; color: ${theme.labelColor}; font-style: italic;">[ Official Stamp ]</span>
              </div>
              <div style="font-size: 11px; font-weight: 900; color: ${theme.primary}; margin-top: 4px;">
                ${receivedBy}
              </div>
              <div style="font-size: 9px; color: ${theme.labelColor}; font-weight: 700;">Authorized Officer</div>
            </div>
          </div>

        </div>

        <!-- Bottom Audit Line -->
        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px dashed ${theme.borderCell}; margin-top: 10px; padding-top: 5px; font-size: 9px; color: ${theme.labelColor}; font-weight: 700;">
          <span>Computer Generated Official Payment Receipt • Citi Stone Properties & Construction</span>
          <span>Valid with Authorized Stamp</span>
        </div>
      </div>

    </div>
  `;
}
