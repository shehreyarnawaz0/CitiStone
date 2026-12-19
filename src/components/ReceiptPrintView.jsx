import React, { useState, useEffect } from 'react';
import {
  X,
  Printer,
  FileDown,
  ExternalLink,
  CheckCircle2,
  Settings2,
  Sparkles,
} from 'lucide-react';
import { generateFullReceiptHtml } from '../utils/generateReceiptHtml';
import { printReceiptDirect, saveReceiptPDF, openPathInSystem, getSystemPrinters } from '../utils/storage';

export default function ReceiptPrintView({ receipt, data, onClose, onNotify }) {
  const [loading, setLoading] = useState(false);
  const [printers, setPrinters] = useState([]);
  const [selectedPrinter, setSelectedPrinter] = useState('');
  const [printMode, setPrintMode] = useState('color'); // 'color' or 'bw'

  const settings = data?.settings || {};
  const receiptHtml = receipt ? generateFullReceiptHtml(receipt, null, null, null, settings, { printMode }) : '';

  function isMonoPrinter(name = '') {
    const n = name.toLowerCase();
    return n.includes('laserjet') || n.includes('mono') || n.includes('1005') || 
           n.includes('1006') || n.includes('1020') || n.includes('1102') || 
           n.includes('p1102') || n.includes('p1006') || n.includes('brother hl');
  }

  useEffect(() => {
    async function loadPrinters() {
      try {
        const list = await getSystemPrinters();
        if (list && list.length > 0) {
          setPrinters(list);
          // Look for default or HP LaserJet
          const hpPrinter = list.find((p) => isMonoPrinter(p.name));
          const defaultPrn = list.find((p) => p.isDefault);
          
          if (hpPrinter) {
            setSelectedPrinter(hpPrinter.name);
            setPrintMode('bw'); // Default HP LaserJet to B&W
          } else if (defaultPrn) {
            setSelectedPrinter(defaultPrn.name);
            if (isMonoPrinter(defaultPrn.name)) setPrintMode('bw');
          } else {
            setSelectedPrinter(list[0].name);
            if (isMonoPrinter(list[0].name)) setPrintMode('bw');
          }
        }
      } catch (e) {
        console.error('Error fetching printers:', e);
      }
    }
    loadPrinters();
  }, []);

  const handlePrinterChange = (e) => {
    const prnName = e.target.value;
    setSelectedPrinter(prnName);
    if (isMonoPrinter(prnName)) {
      setPrintMode('bw');
    }
  };

  if (!receipt) return null;

  // Direct silent print to selected printer (e.g. HP LaserJet P1006)
  const handleDirectPrint = async () => {
    try {
      setLoading(true);
      const prnName = selectedPrinter || '';
      const res = await printReceiptDirect({
        html: receiptHtml,
        deviceName: prnName,
        silent: true,
        color: printMode === 'color',
        printMode: printMode,
      });

      if (res && res.success === false) {
        throw new Error(res.error || 'Direct print failed');
      }

      onNotify?.({
        type: 'success',
        message: `Slip sent directly to ${prnName || 'printer'} (${printMode === 'bw' ? 'B&W Mode' : 'Color Mode'})!`,
        sub: 'Printer is spooling the payment slip...',
      });
    } catch (err) {
      console.error(err);
      alert(`Print error: ${err.message}\nTip: Try "Print via Dialog" or "Save PDF".`);
    } finally {
      setLoading(false);
    }
  };

  // Open system print dialog
  const handleDialogPrint = async () => {
    try {
      setLoading(true);
      const res = await printReceiptDirect({
        html: receiptHtml,
        deviceName: selectedPrinter || '',
        silent: false,
        color: printMode === 'color',
        printMode: printMode,
      });

      if (res && res.success === false) {
        throw new Error(res.error || 'Print dialog closed');
      }

      onNotify?.({
        type: 'success',
        message: 'Print dialog opened successfully',
      });
    } catch (err) {
      console.error(err);
      alert('Print dialog error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSavePdf = async () => {
    try {
      setLoading(true);
      const meta = {
        receiptNumber: receipt.receiptNumber,
        clientName: receipt.clientName || 'Client',
        date: receipt.date,
        receiptFolder: settings?.receiptFolder,
      };
      const res = await saveReceiptPDF(receiptHtml, meta);
      if (res.success) {
        onNotify?.({
          type: 'success',
          message: `PDF Saved (${printMode === 'bw' ? 'Black & White' : 'Color'})!`,
          sub: res.filePath,
        });
        if (res.filePath) {
          openPathInSystem(res.filePath);
        }
      }
    } catch (err) {
      alert('Save PDF error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[95vh] flex flex-col shadow-2xl overflow-hidden text-slate-900">
        
        {/* Top Control Bar */}
        <div className="bg-slate-50 px-5 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <span className="font-extrabold text-slate-900 text-sm">
              Slip: <span className="font-mono text-blue-700">{receipt.receiptNumber}</span>
            </span>
            <span className="text-xs bg-blue-100 text-blue-800 font-bold px-2.5 py-0.5 rounded-full">
              {receipt.clientName}
            </span>
            {receipt.phase && (
              <span className="text-xs bg-slate-200 text-slate-700 font-medium px-2 py-0.5 rounded">
                {receipt.phase}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Color vs B&W Print Profile Switcher */}
            <div className="flex items-center bg-slate-200/90 p-0.5 rounded-xl border border-slate-300">
              <button
                type="button"
                onClick={() => setPrintMode('color')}
                title="Color Print (Vibrant Citi Stone Theme)"
                className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  printMode === 'color'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>🎨 Color</span>
              </button>
              <button
                type="button"
                onClick={() => setPrintMode('bw')}
                title="Black & White (High-contrast, crystal clear on LaserJet printers)"
                className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  printMode === 'bw'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>🖨️ B&W (LaserJet)</span>
              </button>
            </div>

            {/* Printer Selector */}
            {printers.length > 0 && (
              <div className="flex items-center space-x-1 bg-white border border-slate-300 rounded-xl px-2.5 py-1 text-xs text-slate-700 shadow-xs">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-semibold text-slate-500 hidden md:inline">Printer:</span>
                <select
                  value={selectedPrinter}
                  onChange={handlePrinterChange}
                  className="bg-transparent font-bold text-slate-800 text-xs focus:outline-none cursor-pointer max-w-[140px] truncate"
                >
                  {printers.map((prn) => (
                    <option key={prn.name} value={prn.name}>
                      {prn.name} {prn.isDefault ? '(Default)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Direct Print to HP / Selected Printer */}
            <button
              onClick={handleDirectPrint}
              disabled={loading}
              title={selectedPrinter ? `Print directly to ${selectedPrinter}` : 'Direct Print'}
              className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{loading ? 'Printing...' : 'Direct Print'}</span>
            </button>

            {/* System Print Dialog */}
            <button
              onClick={handleDialogPrint}
              disabled={loading}
              title="Open Windows Print Dialog"
              className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs px-3 py-2 rounded-xl border border-slate-300 transition cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5 text-slate-600" />
              <span className="hidden sm:inline">Dialog</span>
            </button>

            {/* Save PDF */}
            <button
              onClick={handleSavePdf}
              disabled={loading}
              className="flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs transition cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>Save PDF</span>
            </button>

            {receipt.pdfPath && (
              <button
                onClick={() => openPathInSystem(receipt.pdfPath)}
                title="Open existing saved PDF"
                className="flex items-center space-x-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs px-2.5 py-2 rounded-xl border border-slate-300 transition cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
                <span className="hidden sm:inline">Open</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition cursor-pointer ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Paper Render Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-slate-100 flex justify-center">
          <div 
            className="w-full max-w-[780px] bg-white text-slate-900 rounded-xl shadow-lg p-3 sm:p-5"
            dangerouslySetInnerHTML={{ __html: receiptHtml }}
          />
        </div>

      </div>
    </div>
  );
}
