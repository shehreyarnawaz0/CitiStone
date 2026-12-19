// Client-side direct PDF download utility for Desktop & Mobile browsers (PWA)
// Uses an isolated iframe so Tailwind v4 oklch() styles never interfere with html2canvas.

function sanitizeFilePart(str, fallback = 'File', maxLen = 40) {
  return String(str || fallback)
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .substring(0, maxLen) || fallback;
}

export function buildReceiptPdfFileName(meta = {}) {
  const safeReceiptNo = sanitizeFilePart(meta.receiptNumber, 'CSP', 30);
  const safeClientName = sanitizeFilePart(meta.clientName, 'Client', 30);
  const dateStr = sanitizeFilePart(meta.date || new Date().toISOString().split('T')[0], 'date', 15);
  return `Receipt_${safeReceiptNo}_${safeClientName}_${dateStr}.pdf`;
}

/**
 * Generates an A4 portrait PDF directly in the browser and triggers file download.
 * Works on Desktop (Chrome/Edge/Firefox/Safari) and Mobile (Android/iOS).
 */
export async function downloadReceiptPDF(receiptHtml, meta = {}) {
  const fileName = buildReceiptPdfFileName(meta);
  const iframe = document.createElement('iframe');

  // Keep iframe off-screen at exact A4 CSS pixel width (210mm at 96dpi ≈ 794px)
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = '794px';
  iframe.style.height = '1123px';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  iframe.setAttribute('aria-hidden', 'true');

  document.body.appendChild(iframe);

  try {
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) {
      throw new Error('Could not initialize PDF renderer iframe.');
    }

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <style>
          * {
            box-sizing: border-box;
            -webkit-font-smoothing: antialiased;
          }
          html, body {
            margin: 0;
            padding: 18px 22px;
            width: 794px;
            background: #ffffff;
            color: #000000;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          }
          .full-receipt-container {
            width: 100% !important;
            max-width: 100% !important;
          }
          img {
            max-width: 100%;
          }
        </style>
      </head>
      <body>${receiptHtml}</body>
      </html>
    `);
    doc.close();

    // Wait briefly for embedded images & layout to settle
    await new Promise((resolve) => {
      const images = Array.from(doc.images || []);
      if (images.length === 0) {
        setTimeout(resolve, 120);
        return;
      }
      let remaining = images.length;
      const done = () => {
        remaining -= 1;
        if (remaining <= 0) setTimeout(resolve, 80);
      };
      images.forEach((img) => {
        if (img.complete) {
          done();
        } else {
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
        }
      });
      setTimeout(resolve, 1500);
    });

    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import('html2canvas'),
      import('jspdf'),
    ]);

    const contentHeight = Math.max(doc.body.scrollHeight, 400);
    iframe.style.height = `${contentHeight + 40}px`;

    const canvas = await html2canvas(doc.body, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      width: 794,
      height: contentHeight,
      windowWidth: 794,
      windowHeight: contentHeight,
      logging: false,
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidth = pdf.internal.pageSize.getWidth(); // 210mm
    const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm
    const margin = 4; // 4mm breathing room
    const maxW = pageWidth - margin * 2;
    const maxH = pageHeight - margin * 2;

    let renderW = maxW;
    let renderH = (canvas.height * renderW) / canvas.width;

    // Fit cleanly onto a single A4 page if taller than printable area
    if (renderH > maxH) {
      const shrinkRatio = maxH / renderH;
      renderH = maxH;
      renderW = renderW * shrinkRatio;
    }

    const offsetX = (pageWidth - renderW) / 2;
    pdf.addImage(imgData, 'JPEG', offsetX, margin, renderW, renderH, undefined, 'FAST');

    // Trigger direct download (works reliably across desktop & mobile browsers)
    const blob = pdf.output('blob');
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Revoke after a delay so mobile browsers finish saving the download
    setTimeout(() => {
      try {
        URL.revokeObjectURL(blobUrl);
      } catch {}
    }, 10000);

    return {
      success: true,
      fileName,
      downloaded: true,
    };
  } catch (err) {
    console.error('Direct PDF generation failed:', err);
    return {
      success: false,
      error: err.message || 'Failed to generate PDF file',
    };
  } finally {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  }
}
