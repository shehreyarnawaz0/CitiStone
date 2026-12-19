import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Printer,
  FileDown,
  Check,
  RefreshCw,
  Search,
  FileCheck2,
  FolderOpen,
  Eye,
  ExternalLink,
  Layers,
  User,
  CreditCard,
  Settings2,
  Plus,
  Trash2,
  Lock,
  Clock,
  History,
  X,
  AlertTriangle,
  Calendar
} from 'lucide-react';
import { numberToWordsPakistani } from '../utils/numberToWords';
import { formatPKR, formatDate, formatCNIC, formatPhone } from '../utils/formatters';
import { generateFullReceiptHtml } from '../utils/generateReceiptHtml';
import { saveReceiptPDF, printReceiptDirect, openPathInSystem, showItemInFolder, getSystemPrinters, isElectron } from '../utils/storage';
import { LOGO_TRANSPARENT_BASE64 } from '../assets/logoBase64';
import {
  CITI_STONE_PHASES,
  RESIDENTIAL_BLOCKS,
  RESIDENTIAL_SIZES,
  COMMERCIAL_BLOCKS,
  COMMERCIAL_SIZES
} from '../utils/constants';

export const PAYMENT_HEADS = [
  { id: 'downPayment', name: 'Down Payment', label: 'Down Payment' },
  { id: 'installment', name: 'Installment', label: 'Installment', hasDetail: true, detailPlaceholder: 'e.g. 1st Installment / Installment # 1' },
  { id: 'booking', name: 'Booking Amount', label: 'Booking Amount' },
  { id: 'possession', name: 'Possession Charges', label: 'Possession Charges' },
  { id: 'transfer', name: 'Transfer Fee', label: 'Transfer Fee' },
  { id: 'other', name: 'Other Charges', label: 'Other Charges', hasDetail: true, detailPlaceholder: 'e.g. Utility Charges / Documentation' },
];

export default function ReceiptGenerator({
  data,
  onSaveData,
  onNotify,
}) {
  const settings = data?.settings || {};

  // Printers detection & Print Mode ('color' or 'bw')
  const [printers, setPrinters] = useState([]);
  const [selectedPrinter, setSelectedPrinter] = useState('');
  const [printMode, setPrintMode] = useState('color');

  function isMonoPrinter(name = '') {
    const n = (name || '').toLowerCase();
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
          const hpPrinter = list.find((p) => isMonoPrinter(p.name));
          const defaultPrn = list.find((p) => p.isDefault);
          if (hpPrinter) {
            setSelectedPrinter(hpPrinter.name);
            setPrintMode('bw'); // Default HP LaserJet to crisp B&W
          } else if (defaultPrn) {
            setSelectedPrinter(defaultPrn.name);
            if (isMonoPrinter(defaultPrn.name)) setPrintMode('bw');
          } else {
            setSelectedPrinter(list[0].name);
            if (isMonoPrinter(list[0].name)) setPrintMode('bw');
          }
        }
      } catch (e) {
        console.error('Failed to load system printers:', e);
      }
    }
    loadPrinters();
  }, []);

  // Auto-assign receipt number strictly from a numeric sequence counter (no client records stored)
  const nextSeqNumber = useMemo(() => {
    const seq = parseInt(settings?.nextReceiptSeq, 10);
    return !isNaN(seq) && seq >= 1 ? seq : 1001;
  }, [settings?.nextReceiptSeq]);

  const nextReceiptNumber = useMemo(() => {
    const prefix = settings?.receiptPrefix || 'CSP-';
    return `${prefix}${nextSeqNumber}`;
  }, [settings?.receiptPrefix, nextSeqNumber]);

  // Form State
  const [editingReceiptId, setEditingReceiptId] = useState(null);
  const [isViewOnly, setIsViewOnly] = useState(false);
  const [receiptNumber, setReceiptNumber] = useState(nextReceiptNumber);

  // Keep receipt number synchronized when sequence counter updates
  useEffect(() => {
    setReceiptNumber(nextReceiptNumber);
  }, [nextReceiptNumber]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  // Phase (CITI_STONE_PHASES + Custom)
  const [selectedPhaseOption, setSelectedPhaseOption] = useState('Etihad Town Phase I');
  const [phase, setPhase] = useState('Etihad Town Phase I');

  // Client Details (User types directly)
  const [clientName, setClientName] = useState('');
  const [clientFatherName, setClientFatherName] = useState('');
  const [clientCnic, setClientCnic] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientAddress, setClientAddress] = useState('');

  // Plot / Unit Allocation (User types directly - Plot # & Block are optional)
  const [category, setCategory] = useState('Residential'); // 'Residential' or 'Commercial'
  const [selectedBlockOption, setSelectedBlockOption] = useState('');
  const [block, setBlock] = useState('');
  const [selectedSizeOption, setSelectedSizeOption] = useState('5 Marla');
  const [size, setSize] = useState('5 Marla');
  const [unitNumber, setUnitNumber] = useState('');
  const [unitType, setUnitType] = useState('Residential Plot');

  // 6-8 Deal Financial Breakdown:
  // 1. Down Payment
  // 2. Own
  // 3. Commission
  // 4. Transfer Charges
  // 5. Other Charges (dynamic multiple charges)
  // 6. Total Amount (Sum of 1-5, auto)
  // 7. Received Amount (Cashier input)
  // 8. Remaining Balance (Total - Received, auto)
  const [downPayment, setDownPayment] = useState('');
  const [ownAmount, setOwnAmount] = useState('');
  const [commissionAmount, setCommissionAmount] = useState('');
  const [transferCharges, setTransferCharges] = useState('');
  const [otherCharges, setOtherCharges] = useState([]); // array of { id, title, amount }
  const [receivedAmount, setReceivedAmount] = useState('');

  // 1-Edit Audit Trail for each amount: tracks addedDate, editedDate, and editCount (lock if editCount >= 1)
  const [amountAudit, setAmountAudit] = useState({
    downPayment: { addedDate: null, editedDate: null, editCount: 0 },
    ownAmount: { addedDate: null, editedDate: null, editCount: 0 },
    commissionAmount: { addedDate: null, editedDate: null, editCount: 0 },
    transferCharges: { addedDate: null, editedDate: null, editCount: 0 },
    receivedAmount: { addedDate: null, editedDate: null, editCount: 0 },
  });

  // Snapshot of loaded amounts for change detection
  const [initialLoadedAmounts, setInitialLoadedAmounts] = useState({
    downPayment: '',
    ownAmount: '',
    commissionAmount: '',
    transferCharges: '',
    receivedAmount: '',
  });

  // Additional Amounts / Payments added over time via "+ Add Amount"
  // Each has: { id, title, amount, paymentMode, chequeOrRefNo, bankName, addedDate, editedDate, editCount, initialAmount }
  const [additionalPayments, setAdditionalPayments] = useState([]);

  // Handle Category Switching (Residential <-> Commercial)
  const handleCategoryChange = (newCat) => {
    setCategory(newCat);
    setSelectedBlockOption('');
    setBlock('');
    if (newCat === 'Commercial') {
      setUnitType('Commercial Plot');
      setSelectedSizeOption('4 Marla');
      setSize('4 Marla');
    } else {
      setUnitType('Residential Plot');
      setSelectedSizeOption('5 Marla');
      setSize('5 Marla');
    }
  };

  const [paymentMode, setPaymentMode] = useState('Cash');
  const [chequeOrRefNo, setChequeOrRefNo] = useState('');
  const [bankName, setBankName] = useState('');
  const [amountInWords, setAmountInWords] = useState('');
  const [notes, setNotes] = useState('');
  const [nextDueDate, setNextDueDate] = useState('');

  // Received By Dropdown with specific names: Imran Khan (top), Usman Khalid, Mian Attique, Zeeshan Afzal
  const [receivedBy, setReceivedBy] = useState('Imran Khan');
  const [customCashier, setCustomCashier] = useState('');

  // UI state
  const [saving, setSaving] = useState(false);
  const isSavingRef = useRef(false);
  const [savedSuccessModal, setSavedSuccessModal] = useState(null);

  // Always editable in stateless Direct PDF Mode
  const isFieldLocked = (_fieldKey) => false;

  // Calculations for Deal Structure
  const numDownPayment = Number(downPayment) || 0;
  const numOwn = Number(ownAmount) || 0;
  const numCommission = Number(commissionAmount) || 0;
  const numTransfer = Number(transferCharges) || 0;
  const numOtherTotal = otherCharges.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const numAdditionalPaymentsTotal = additionalPayments.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  // 6. Total Amount (Sum of 1 to 5 + Additional Payments)
  const totalDealAmount = numDownPayment + numOwn + numCommission + numTransfer + numOtherTotal + numAdditionalPaymentsTotal;

  // 7. Received Amount (Cashier input - NOT including additional payments)
  const numReceivedAmount = Number(receivedAmount) || 0;
  const totalCollectedAmount = numReceivedAmount;

  // 8. Remaining Balance (Total Amount - Total Collected) or Advance / Excess
  const isReceivedExceedingTotal = totalCollectedAmount > totalDealAmount;
  const excessReceivedAmount = isReceivedExceedingTotal ? (totalCollectedAmount - totalDealAmount) : 0;
  const remainingBalance = Math.max(0, totalDealAmount - totalCollectedAmount);

  // Synchronize Pakistani words with Total Collected Amount
  useEffect(() => {
    if (totalCollectedAmount > 0) {
      setAmountInWords(numberToWordsPakistani(totalCollectedAmount));
    } else {
      setAmountInWords('');
    }
  }, [totalCollectedAmount]);

  // Handlers for Additional Payments (+ Add Amount)
  const handleAddAdditionalPayment = () => {
    const todayStr = new Date().toISOString().split('T')[0];
    setAdditionalPayments((prev) => [
      ...prev,
      {
        id: `add_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        title: '',
        amount: '',
        paymentMode: 'Cash',
        chequeOrRefNo: '',
        bankName: '',
        addedDate: todayStr,
        editedDate: null,
        editCount: 0,
        initialAmount: null,
        isNew: true,
        isAdditional: true,
      },
    ]);
  };

  const handleAdditionalPaymentChange = (id, field, value) => {
    setAdditionalPayments((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const isItemLocked = !item.isNew && (item.editCount || 0) >= 1;
        if (field === 'amount') {
          // If locked (edited once already in a previous session), block modification
          if (isItemLocked) return item;
          return { ...item, [field]: value.replace(/[^0-9]/g, '') };
        }
        if (isItemLocked && (field === 'title' || field === 'paymentMode')) return item;
        return { ...item, [field]: value };
      })
    );
  };

  const handleRemoveAdditionalPayment = (id) => {
    setAdditionalPayments((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target && !target.isNew && (target.editCount || 0) >= 1) {
        alert('This payment has already been finalized and locked. It cannot be removed.');
        return prev;
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  // Handler helpers for Other Charges (item 5, can be multiple)
  const handleAddOtherCharge = () => {
    setOtherCharges((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), title: '', amount: '' },
    ]);
  };

  const handleRemoveOtherCharge = (id) => {
    setOtherCharges((prev) => prev.filter((item) => item.id !== id));
  };

  const handleOtherChargeChange = (id, field, value) => {
    setOtherCharges((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (field === 'amount') {
          return { ...item, [field]: value.replace(/[^0-9]/g, '') };
        }
        return { ...item, [field]: value };
      })
    );
  };

  const activeCashierName = receivedBy === 'Other' ? (customCashier || 'Authorized Cashier') : receivedBy;

  // Payment Items array (with Added Date & Edited Date for every entry)
  const paymentItems = useMemo(() => {
    const items = [];
    if (numDownPayment > 0 || downPayment) {
      items.push({
        id: 'downPayment',
        name: 'Down Payment',
        label: 'Down Payment',
        amount: numDownPayment,
        addedDate: amountAudit.downPayment?.addedDate || date,
        editedDate: amountAudit.downPayment?.editedDate,
        editCount: amountAudit.downPayment?.editCount || 0,
      });
    }
    if (numOwn > 0 || ownAmount) {
      items.push({
        id: 'own',
        name: 'Own / Profit',
        label: 'Own / Profit',
        amount: numOwn,
        addedDate: amountAudit.ownAmount?.addedDate || date,
        editedDate: amountAudit.ownAmount?.editedDate,
        editCount: amountAudit.ownAmount?.editCount || 0,
      });
    }
    if (numCommission > 0 || commissionAmount) {
      items.push({
        id: 'commission',
        name: 'Commission',
        label: 'Commission',
        amount: numCommission,
        addedDate: amountAudit.commissionAmount?.addedDate || date,
        editedDate: amountAudit.commissionAmount?.editedDate,
        editCount: amountAudit.commissionAmount?.editCount || 0,
      });
    }
    if (numTransfer > 0 || transferCharges) {
      items.push({
        id: 'transfer',
        name: 'Transfer Charges',
        label: 'Transfer Charges',
        amount: numTransfer,
        addedDate: amountAudit.transferCharges?.addedDate || date,
        editedDate: amountAudit.transferCharges?.editedDate,
        editCount: amountAudit.transferCharges?.editCount || 0,
      });
    }
    otherCharges.forEach((item, idx) => {
      const amt = Number(item.amount) || 0;
      const title = (item.title && item.title.trim()) ? item.title.trim() : `Other Charge #${idx + 1}`;
      if (amt > 0 || (item.title && item.title.trim())) {
        items.push({
          id: `other_${item.id || idx}`,
          name: title,
          label: title,
          amount: amt,
          addedDate: item.addedDate || date,
          editedDate: item.editedDate,
          editCount: item.editCount || 0,
        });
      }
    });

    // Additional payments added via "+ Add Amount"
    additionalPayments.forEach((p, idx) => {
      const pAmt = Number(p.amount) || 0;
      const pTitle = (p.title && p.title.trim()) ? p.title.trim() : `Additional Payment #${idx + 1}`;
      if (pAmt > 0 || (p.title && p.title.trim())) {
        items.push({
          id: p.id || `add_${idx}`,
          name: pTitle,
          label: pTitle,
          amount: pAmt,
          paymentMode: p.paymentMode || paymentMode,
          chequeOrRefNo: p.chequeOrRefNo,
          bankName: p.bankName,
          addedDate: p.addedDate || date,
          editedDate: p.editedDate,
          editCount: p.editCount || 0,
          isAdditional: true,
        });
      }
    });

    if (items.length === 0) {
      items.push({
        id: 'downPayment',
        name: 'Down Payment',
        label: 'Down Payment',
        amount: numReceivedAmount,
        addedDate: amountAudit.downPayment?.addedDate || date,
        editedDate: amountAudit.downPayment?.editedDate,
        editCount: amountAudit.downPayment?.editCount || 0,
      });
    }

    return items;
  }, [
    numDownPayment,
    downPayment,
    numOwn,
    ownAmount,
    numCommission,
    commissionAmount,
    numTransfer,
    transferCharges,
    otherCharges,
    additionalPayments,
    amountAudit,
    date,
    paymentMode,
    numReceivedAmount
  ]);

  // Combined paymentFor string
  const combinedPaymentFor = useMemo(() => {
    const activeItems = paymentItems.filter((item) => item.amount > 0);
    const targetItems = activeItems.length > 0 ? activeItems : paymentItems;
    return targetItems.map((item) => item.label || item.name).join(' + ');
  }, [paymentItems]);

  // Draft Receipt for live preview and saving
  const draftReceipt = useMemo(() => {
    return {
      id: editingReceiptId || receiptNumber,
      receiptNumber,
      date,
      phase,
      clientName: clientName || 'Walk-in Client',
      clientFatherName,
      clientCnic,
      clientPhone,
      clientEmail,
      clientAddress,
      unitNumber: unitNumber ? unitNumber.trim() : '',
      category,
      block: block ? block.trim() : '',
      size,
      unitType,
      // 1 to 5 Deal fields
      downPayment: numDownPayment,
      ownAmount: numOwn,
      commissionAmount: numCommission,
      transferCharges: numTransfer,
      otherCharges,
      additionalPayments,
      amountAudit,
      // 6 to 8 Totals
      totalAmount: totalDealAmount,
      totalPrice: totalDealAmount,
      receivedAmount: totalCollectedAmount,
      amount: totalCollectedAmount,
      remainingBalance,
      paymentFor: combinedPaymentFor,
      paymentItems,
      paymentMode,
      chequeOrRefNo,
      bankName,
      amountInWords: amountInWords || (totalCollectedAmount > 0 ? numberToWordsPakistani(totalCollectedAmount) : 'Zero Rupees Only'),
      notes,
      nextDueDate,
      receivedBy: activeCashierName,
    };
  }, [
    editingReceiptId,
    receiptNumber,
    date,
    phase,
    clientName,
    clientFatherName,
    clientCnic,
    clientPhone,
    clientEmail,
    clientAddress,
    unitNumber,
    category,
    block,
    size,
    unitType,
    numDownPayment,
    numOwn,
    numCommission,
    numTransfer,
    otherCharges,
    additionalPayments,
    amountAudit,
    totalDealAmount,
    totalCollectedAmount,
    remainingBalance,
    combinedPaymentFor,
    paymentItems,
    paymentMode,
    chequeOrRefNo,
    bankName,
    amountInWords,
    notes,
    nextDueDate,
    activeCashierName,
  ]);

  // Clear everything to a clean new slip
  const handleClearForm = () => {
    setIsViewOnly(false);
    setReceiptNumber(nextReceiptNumber);
    setDate(new Date().toISOString().split('T')[0]);
    setEditingReceiptId(null);
    setAmountAudit({
      downPayment: { addedDate: null, editedDate: null, editCount: 0 },
      ownAmount: { addedDate: null, editedDate: null, editCount: 0 },
      commissionAmount: { addedDate: null, editedDate: null, editCount: 0 },
      transferCharges: { addedDate: null, editedDate: null, editCount: 0 },
      receivedAmount: { addedDate: null, editedDate: null, editCount: 0 },
    });
    setInitialLoadedAmounts({
      downPayment: '',
      ownAmount: '',
      commissionAmount: '',
      transferCharges: '',
      receivedAmount: '',
    });
    setAdditionalPayments([]);
    setSelectedPhaseOption('Etihad Town Phase I');
    setPhase('Etihad Town Phase I');
    setClientName('');
    setClientFatherName('');
    setClientCnic('');
    setClientPhone('');
    setClientEmail('');
    setClientAddress('');
    setCategory('Residential');
    setUnitType('Residential Plot');
    setSelectedBlockOption('');
    setBlock('');
    setSelectedSizeOption('5 Marla');
    setSize('5 Marla');
    setUnitNumber('');
    setDownPayment('');
    setOwnAmount('');
    setCommissionAmount('');
    setTransferCharges('');
    setOtherCharges([]);
    setReceivedAmount('');
    setAmountInWords('');
    setChequeOrRefNo('');
    setBankName('');
    setNotes('');
    setNextDueDate('');
    setPaymentMode('Cash');
    setReceivedBy('Imran Khan');
  };

  // Save / Download PDF directly (no client data stored on portal)
  const handleSaveReceipt = async (actionType = 'pdf') => {
    if (isSavingRef.current || saving) {
      return;
    }
    if (!clientName.trim()) {
      alert('Please enter Client Name.');
      return;
    }
    if (totalDealAmount <= 0 && totalCollectedAmount <= 0) {
      alert('Please enter deal breakdown amounts or a Received Amount greater than 0.');
      return;
    }

    isSavingRef.current = true;
    setSaving(true);

    try {
      const todayStr = new Date().toISOString().split('T')[0];

      // Build clean payment items list for the PDF
      const finalPaymentItems = [];
      if (numDownPayment > 0 || downPayment) {
        finalPaymentItems.push({
          id: 'downPayment',
          name: 'Down Payment',
          label: 'Down Payment',
          amount: numDownPayment,
          addedDate: date || todayStr,
        });
      }
      if (numOwn > 0 || ownAmount) {
        finalPaymentItems.push({
          id: 'own',
          name: 'Own / Profit',
          label: 'Own / Profit',
          amount: numOwn,
          addedDate: date || todayStr,
        });
      }
      if (numCommission > 0 || commissionAmount) {
        finalPaymentItems.push({
          id: 'commission',
          name: 'Commission',
          label: 'Commission',
          amount: numCommission,
          addedDate: date || todayStr,
        });
      }
      if (numTransfer > 0 || transferCharges) {
        finalPaymentItems.push({
          id: 'transfer',
          name: 'Transfer Charges',
          label: 'Transfer Charges',
          amount: numTransfer,
          addedDate: date || todayStr,
        });
      }
      otherCharges.forEach((item, idx) => {
        const amt = Number(item.amount) || 0;
        const title = (item.title && item.title.trim()) ? item.title.trim() : `Other Charge #${idx + 1}`;
        if (amt > 0 || (item.title && item.title.trim())) {
          finalPaymentItems.push({
            id: `other_${item.id || idx}`,
            name: title,
            label: title,
            amount: amt,
            addedDate: item.addedDate || date || todayStr,
          });
        }
      });
      additionalPayments.forEach((p, idx) => {
        const pAmt = Number(p.amount) || 0;
        const pTitle = (p.title && p.title.trim()) ? p.title.trim() : `Additional Payment #${idx + 1}`;
        if (pAmt > 0 || (p.title && p.title.trim())) {
          finalPaymentItems.push({
            id: p.id || `add_${idx}`,
            name: pTitle,
            label: pTitle,
            amount: pAmt,
            paymentMode: p.paymentMode || paymentMode,
            chequeOrRefNo: p.chequeOrRefNo,
            bankName: p.bankName,
            addedDate: p.addedDate || date || todayStr,
            isAdditional: true,
          });
        }
      });
      if (finalPaymentItems.length === 0) {
        finalPaymentItems.push({
          id: 'downPayment',
          name: 'Down Payment',
          label: 'Down Payment',
          amount: totalCollectedAmount,
          addedDate: date || todayStr,
        });
      }

      const finalReceiptNumber = (receiptNumber || nextReceiptNumber).trim().toUpperCase();
      const finalDraftReceipt = {
        ...draftReceipt,
        id: finalReceiptNumber,
        receiptNumber: finalReceiptNumber,
        paymentItems: finalPaymentItems,
        receivedAmount: totalCollectedAmount,
        amount: totalCollectedAmount,
        remainingBalance: remainingBalance,
      };

      const fullHtml = generateFullReceiptHtml(
        finalDraftReceipt,
        null,
        null,
        null,
        settings,
        { printMode }
      );

      const meta = {
        receiptNumber: finalReceiptNumber,
        clientName: clientName.trim(),
        date: finalDraftReceipt.date,
        receiptFolder: settings?.receiptFolder,
      };

      // 1. Save / Download PDF directly to desktop or mobile
      const pdfResult = await saveReceiptPDF(fullHtml, meta);
      if (pdfResult && pdfResult.success === false) {
        throw new Error(pdfResult.error || 'PDF could not be generated.');
      }

      // 2. Optional Print handling
      if (actionType === 'direct' && isElectron) {
        const prnName = selectedPrinter || '';
        const printRes = await printReceiptDirect({
          html: fullHtml,
          deviceName: prnName,
          silent: true,
          color: printMode === 'color',
          printMode: printMode,
        });

        if (printRes && printRes.success === false) {
          console.warn('Silent print notice:', printRes.error);
        }

        onNotify?.({
          type: 'success',
          message: `Sent to ${prnName || 'printer'} (${printMode === 'bw' ? 'B&W Mode' : 'Color Mode'})!`,
          sub: 'PDF saved & print job sent.',
        });
      } else if (actionType === 'dialog') {
        await printReceiptDirect({
          html: fullHtml,
          deviceName: selectedPrinter || '',
          silent: false,
          color: printMode === 'color',
          printMode: printMode,
        });
      }

      // 3. Persist ONLY the incremented receipt counter (NO client data or receipt history!)
      const match = finalReceiptNumber.match(/(\d+)$/);
      const usedSeq = match ? parseInt(match[1], 10) : nextSeqNumber;
      const updatedNextSeq = Math.max(nextSeqNumber + 1, (isNaN(usedSeq) ? nextSeqNumber : usedSeq) + 1);
      await onSaveData?.({
        settings: {
          ...settings,
          nextReceiptSeq: updatedNextSeq,
          updatedAt: new Date().toISOString(),
        },
      });

      // 4. Success modal (keeps HTML in memory temporarily only for "Download Again")
      setSavedSuccessModal({
        receiptNumber: finalReceiptNumber,
        clientName: clientName.trim(),
        amount: totalCollectedAmount > 0 ? totalCollectedAmount : totalDealAmount,
        filePath: pdfResult?.filePath || '',
        fileName: pdfResult?.fileName || '',
        html: fullHtml,
        meta,
      });

      onNotify?.({
        type: 'success',
        message: `PDF ${finalReceiptNumber} ${pdfResult?.downloaded ? 'Downloaded!' : 'Saved!'}`,
        sub: pdfResult?.filePath
          ? `Saved at: ${pdfResult.filePath}`
          : (pdfResult?.fileName || 'Saved to your device Downloads folder'),
      });
    } catch (err) {
      console.error('PDF generation error:', err);
      alert('Error generating PDF: ' + err.message);
    } finally {
      isSavingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top Bar */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
            Create Payment Slip (Direct PDF)
          </h2>
          <p className="text-[11px] text-slate-500">
            Fill details below and download the A4 PDF directly to your desktop or mobile. No client data is saved on the portal.
          </p>
        </div>

        <button
          type="button"
          onClick={handleClearForm}
          className="flex items-center justify-center space-x-1.5 text-xs text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3.5 py-2 rounded-xl border border-slate-300 font-semibold transition cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
          <span>Clear / New Blank Form</span>
        </button>
      </div>

      {/* CREATE PAYMENT SLIP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
          {/* Left Form: 7 Cols */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs text-slate-900">

            {isViewOnly ? (
              <div className="bg-slate-100 border-2 border-slate-300 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-900 shadow-xs">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-slate-200 rounded-lg">
                    <Lock className="w-5 h-5 text-slate-700" />
                  </div>
                  <div>
                    <span className="font-extrabold text-sm text-slate-800">🔒 View-Only Mode: Slip {receiptNumber}</span>
                    <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                      Ye payment slip doosre terminal / officer ny banai hai. Sirf banane wala hi isy edit kr sakta hai. Aap is slip ko view aur print kr sakte hain.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClearForm}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-xl font-bold text-xs transition cursor-pointer self-start sm:self-auto shadow-xs whitespace-nowrap"
                >
                  + Nayi Slip Banayein
                </button>
              </div>
            ) : editingReceiptId ? (
              <div className="bg-amber-50 border-2 border-amber-400 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-950 shadow-xs">
                <div className="flex items-center space-x-2">
                  <span className="text-base">⚠️</span>
                  <div>
                    <span className="font-extrabold">Editing Slip: {receiptNumber} (Your Slip)</span>
                    <p className="text-[11px] text-amber-800 font-medium mt-0.5">
                      Aap is slip ko edit kr sakty hain. Tabdeeli k baad Save & Print pr click karein.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleClearForm}
                  className="text-amber-900 bg-amber-200/80 hover:bg-amber-300 px-3 py-1.5 rounded-lg font-bold text-xs transition cursor-pointer self-start sm:self-auto"
                >
                  Cancel Edit & New Slip
                </button>
              </div>
            ) : null}

            {/* Row 1: Receipt Number, Date, Phase */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Receipt Number
                </label>
                <input
                  type="text"
                  value={receiptNumber}
                  onChange={(e) => setReceiptNumber(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-extrabold text-blue-700 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-800 mb-1">
                  Phase <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedPhaseOption}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedPhaseOption(val);
                    if (val !== 'Other') {
                      setPhase(val);
                    } else {
                      setPhase('');
                    }
                  }}
                  className="w-full bg-blue-50/70 border border-blue-300 rounded-xl px-3 py-2 text-xs font-bold text-blue-900 focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  {CITI_STONE_PHASES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                  <option value="Other">Other (Custom Phase)</option>
                </select>

                {selectedPhaseOption === 'Other' && (
                  <input
                    type="text"
                    required
                    placeholder="Type custom phase name..."
                    value={phase}
                    onChange={(e) => setPhase(e.target.value)}
                    className="mt-2 w-full bg-white border border-blue-300 rounded-xl px-3 py-1.5 text-xs font-bold text-blue-900 focus:outline-none focus:border-blue-500"
                  />
                )}
              </div>
            </div>

            {/* Section: Client Details */}
            <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between pb-1 border-b border-slate-200">
                <span className="text-xs font-extrabold text-blue-800 uppercase tracking-wider flex items-center space-x-1.5">
                  <User className="w-3.5 h-3.5" />
                  <span>Client Particulars</span>
                </span>
                <span className="text-[10px] text-slate-500">Free typing - No old client auto-fills</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Client Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Enter full name"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Father / Husband Name
                  </label>
                  <input
                    type="text"
                    placeholder="Father / Husband name"
                    value={clientFatherName}
                    onChange={(e) => setClientFatherName(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone / Mobile
                  </label>
                  <input
                    type="text"
                    placeholder="0300-1234567"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    CNIC
                  </label>
                  <input
                    type="text"
                    placeholder="35201-XXXXXXX-X"
                    value={clientCnic}
                    onChange={(e) => setClientCnic(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email / Gmail
                  </label>
                  <input
                    type="email"
                    placeholder="client@gmail.com"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Address
                </label>
                <input
                  type="text"
                  placeholder="Permanent / Postal Address"
                  value={clientAddress}
                  onChange={(e) => setClientAddress(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Section: Property & Unit Allocation */}
            <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between pb-1 border-b border-slate-200">
                <span className="text-xs font-extrabold text-blue-800 uppercase tracking-wider flex items-center space-x-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Property & Unit Particulars</span>
                </span>
                <span className="text-[10px] text-slate-500">Unit identification</span>
              </div>

              {/* Category Selector Tabs */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-2.5 rounded-xl border border-slate-200 shadow-xs">
                <span className="text-xs font-bold text-slate-700">Property Category:</span>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => handleCategoryChange('Residential')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${
                      category === 'Residential'
                        ? 'bg-blue-600 text-white shadow-xs ring-2 ring-blue-200'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span>🏡 Residential</span>
                    {category === 'Residential' && <span className="text-[10px]">✓</span>}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCategoryChange('Commercial')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 ${
                      category === 'Commercial'
                        ? 'bg-amber-600 text-white shadow-xs ring-2 ring-amber-200'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <span>🏢 Commercial</span>
                    {category === 'Commercial' && <span className="text-[10px]">✓</span>}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Plot Number (Optional) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Plot #
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Plot # 45 / Shop # 12 (Optional)"
                    value={unitNumber}
                    onChange={(e) => setUnitNumber(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Block Selection (Optional - Blank if not selected) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {category === 'Commercial' ? 'Commercial Block' : 'Block'}
                  </label>
                  <select
                    value={selectedBlockOption}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedBlockOption(val);
                      if (val === '') {
                        setBlock('');
                      } else if (val !== 'Other') {
                        setBlock(val);
                      } else {
                        setBlock('');
                      }
                    }}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="">None / Blank</option>
                    {(category === 'Commercial' ? COMMERCIAL_BLOCKS : RESIDENTIAL_BLOCKS).map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                    <option value="Other">Other (Custom Block)</option>
                  </select>

                  {selectedBlockOption === 'Other' && (
                    <input
                      type="text"
                      placeholder="Type custom block name..."
                      value={block}
                      onChange={(e) => setBlock(e.target.value)}
                      className="mt-2 w-full bg-white border border-blue-300 rounded-lg px-3 py-1.5 text-xs font-bold text-blue-900 focus:outline-none focus:border-blue-500"
                    />
                  )}
                </div>

                {/* Size Selection (Dynamic) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Size <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={selectedSizeOption}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedSizeOption(val);
                      if (val !== 'Other') {
                        setSize(val);
                      } else {
                        setSize('');
                      }
                    }}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    {(category === 'Commercial' ? COMMERCIAL_SIZES : RESIDENTIAL_SIZES).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                    <option value="Other">Other (Custom Size)</option>
                  </select>

                  {selectedSizeOption === 'Other' && (
                    <input
                      type="text"
                      placeholder="e.g. 7 Marla / 15 Marla"
                      value={size}
                      onChange={(e) => setSize(e.target.value)}
                      className="mt-2 w-full bg-white border border-blue-300 rounded-lg px-3 py-1.5 text-xs font-bold text-blue-900 focus:outline-none focus:border-blue-500"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Section: Payment & Financial Details */}
            <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-5">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-sm font-black text-blue-900 uppercase tracking-wider flex items-center space-x-2">
                  <CreditCard className="w-5 h-5 text-blue-600" />
                  <span>Payment & Financial Details</span>
                </span>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>Live Calculation Active</span>
                </span>
              </div>

              {/* Deal Breakdown Inputs: 1. Down Payment, 2. Own, 3. Commission, 4. Transfer */}
              {/* Spacious 2-Column Grid with Extra Large Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 1. Down Payment */}
                <div className={`rounded-2xl p-4 sm:p-5 border-2 shadow-sm transition space-y-2 ${
                  isFieldLocked('downPayment')
                    ? 'bg-slate-100/90 border-slate-300'
                    : 'bg-white border-blue-100 hover:border-blue-300'
                }`}>
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <label className="text-sm font-extrabold text-slate-800 flex items-center space-x-2">
                      <span className={`w-3 h-3 rounded-full ${isFieldLocked('downPayment') ? 'bg-slate-400' : 'bg-blue-600'}`}></span>
                      <span>1. Down Payment</span>
                    </label>
                    <div className="flex items-center space-x-2">
                      {editingReceiptId && isFieldLocked('downPayment') ? (
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-300 px-2 py-0.5 rounded-full flex items-center space-x-1">
                          <Lock className="w-2.5 h-2.5" />
                          <span>Locked (Edited once)</span>
                        </span>
                      ) : editingReceiptId ? (
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full flex items-center space-x-1">
                          <Clock className="w-2.5 h-2.5" />
                          <span>1 Edit Allowed</span>
                        </span>
                      ) : null}
                      {numDownPayment > 0 && (
                        <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                          {formatPKR(numDownPayment)}
                        </span>
                      )}
                    </div>
                  </div>

                  {editingReceiptId && (amountAudit.downPayment?.addedDate || amountAudit.downPayment?.editedDate) && (
                    <div className="text-[10px] text-slate-500 font-medium">
                      {amountAudit.downPayment?.addedDate && <span>Added: {formatDate(amountAudit.downPayment.addedDate)}</span>}
                      {amountAudit.downPayment?.editedDate && (
                        <span className="text-blue-700 font-bold ml-2">• Edited: {formatDate(amountAudit.downPayment.editedDate)}</span>
                      )}
                    </div>
                  )}

                  <div className="relative">
                    <span className="absolute left-3.5 top-3 text-xs font-black text-slate-500 bg-slate-200/80 px-2 py-0.5 rounded">
                      PKR
                    </span>
                    <input
                      type="text"
                      placeholder="e.g. 500,000"
                      disabled={isFieldLocked('downPayment')}
                      readOnly={isFieldLocked('downPayment')}
                      value={downPayment}
                      onChange={(e) => {
                        if (isFieldLocked('downPayment')) return;
                        setDownPayment(e.target.value.replace(/[^0-9]/g, ''));
                      }}
                      className={`w-full border-2 rounded-xl pl-16 pr-4 py-3 text-base sm:text-lg font-mono font-black transition ${
                        isFieldLocked('downPayment')
                          ? 'bg-slate-200/60 border-slate-300 text-slate-500 cursor-not-allowed'
                          : 'bg-slate-50/70 border-slate-300 text-blue-900 focus:outline-none focus:border-blue-600 focus:bg-white focus:ring-3 focus:ring-blue-100'
                      }`}
                    />
                  </div>
                </div>

                {/* 2. Own */}
                <div className={`rounded-2xl p-4 sm:p-5 border-2 shadow-sm transition space-y-2 ${
                  isFieldLocked('ownAmount')
                    ? 'bg-slate-100/90 border-slate-300'
                    : 'bg-white border-amber-100 hover:border-amber-300'
                }`}>
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <label className="text-sm font-extrabold text-slate-800 flex items-center space-x-2">
                      <span className={`w-3 h-3 rounded-full ${isFieldLocked('ownAmount') ? 'bg-slate-400' : 'bg-amber-500'}`}></span>
                      <span>2. Own / Profit</span>
                    </label>
                    <div className="flex items-center space-x-2">
                      {editingReceiptId && isFieldLocked('ownAmount') ? (
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-300 px-2 py-0.5 rounded-full flex items-center space-x-1">
                          <Lock className="w-2.5 h-2.5" />
                          <span>Locked (Edited once)</span>
                        </span>
                      ) : editingReceiptId ? (
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full flex items-center space-x-1">
                          <Clock className="w-2.5 h-2.5" />
                          <span>1 Edit Allowed</span>
                        </span>
                      ) : null}
                      {numOwn > 0 && (
                        <span className="text-xs font-mono font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                          {formatPKR(numOwn)}
                        </span>
                      )}
                    </div>
                  </div>

                  {editingReceiptId && (amountAudit.ownAmount?.addedDate || amountAudit.ownAmount?.editedDate) && (
                    <div className="text-[10px] text-slate-500 font-medium">
                      {amountAudit.ownAmount?.addedDate && <span>Added: {formatDate(amountAudit.ownAmount.addedDate)}</span>}
                      {amountAudit.ownAmount?.editedDate && (
                        <span className="text-blue-700 font-bold ml-2">• Edited: {formatDate(amountAudit.ownAmount.editedDate)}</span>
                      )}
                    </div>
                  )}

                  <div className="relative">
                    <span className="absolute left-3.5 top-3 text-xs font-black text-slate-500 bg-slate-200/80 px-2 py-0.5 rounded">
                      PKR
                    </span>
                    <input
                      type="text"
                      placeholder="e.g. 200,000"
                      disabled={isFieldLocked('ownAmount')}
                      readOnly={isFieldLocked('ownAmount')}
                      value={ownAmount}
                      onChange={(e) => {
                        if (isFieldLocked('ownAmount')) return;
                        setOwnAmount(e.target.value.replace(/[^0-9]/g, ''));
                      }}
                      className={`w-full border-2 rounded-xl pl-16 pr-4 py-3 text-base sm:text-lg font-mono font-black transition ${
                        isFieldLocked('ownAmount')
                          ? 'bg-slate-200/60 border-slate-300 text-slate-500 cursor-not-allowed'
                          : 'bg-slate-50/70 border-slate-300 text-amber-900 focus:outline-none focus:border-amber-600 focus:bg-white focus:ring-3 focus:ring-amber-100'
                      }`}
                    />
                  </div>
                </div>

                {/* 3. Commission */}
                <div className={`rounded-2xl p-4 sm:p-5 border-2 shadow-sm transition space-y-2 ${
                  isFieldLocked('commissionAmount')
                    ? 'bg-slate-100/90 border-slate-300'
                    : 'bg-white border-teal-100 hover:border-teal-300'
                }`}>
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <label className="text-sm font-extrabold text-slate-800 flex items-center space-x-2">
                      <span className={`w-3 h-3 rounded-full ${isFieldLocked('commissionAmount') ? 'bg-slate-400' : 'bg-teal-600'}`}></span>
                      <span>3. Commission</span>
                    </label>
                    <div className="flex items-center space-x-2">
                      {editingReceiptId && isFieldLocked('commissionAmount') ? (
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-300 px-2 py-0.5 rounded-full flex items-center space-x-1">
                          <Lock className="w-2.5 h-2.5" />
                          <span>Locked (Edited once)</span>
                        </span>
                      ) : editingReceiptId ? (
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full flex items-center space-x-1">
                          <Clock className="w-2.5 h-2.5" />
                          <span>1 Edit Allowed</span>
                        </span>
                      ) : null}
                      {numCommission > 0 && (
                        <span className="text-xs font-mono font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md">
                          {formatPKR(numCommission)}
                        </span>
                      )}
                    </div>
                  </div>

                  {editingReceiptId && (amountAudit.commissionAmount?.addedDate || amountAudit.commissionAmount?.editedDate) && (
                    <div className="text-[10px] text-slate-500 font-medium">
                      {amountAudit.commissionAmount?.addedDate && <span>Added: {formatDate(amountAudit.commissionAmount.addedDate)}</span>}
                      {amountAudit.commissionAmount?.editedDate && (
                        <span className="text-blue-700 font-bold ml-2">• Edited: {formatDate(amountAudit.commissionAmount.editedDate)}</span>
                      )}
                    </div>
                  )}

                  <div className="relative">
                    <span className="absolute left-3.5 top-3 text-xs font-black text-slate-500 bg-slate-200/80 px-2 py-0.5 rounded">
                      PKR
                    </span>
                    <input
                      type="text"
                      placeholder="e.g. 50,000"
                      disabled={isFieldLocked('commissionAmount')}
                      readOnly={isFieldLocked('commissionAmount')}
                      value={commissionAmount}
                      onChange={(e) => {
                        if (isFieldLocked('commissionAmount')) return;
                        setCommissionAmount(e.target.value.replace(/[^0-9]/g, ''));
                      }}
                      className={`w-full border-2 rounded-xl pl-16 pr-4 py-3 text-base sm:text-lg font-mono font-black transition ${
                        isFieldLocked('commissionAmount')
                          ? 'bg-slate-200/60 border-slate-300 text-slate-500 cursor-not-allowed'
                          : 'bg-slate-50/70 border-slate-300 text-teal-900 focus:outline-none focus:border-teal-600 focus:bg-white focus:ring-3 focus:ring-teal-100'
                      }`}
                    />
                  </div>
                </div>

                {/* 4. Transfer Charges */}
                <div className={`rounded-2xl p-4 sm:p-5 border-2 shadow-sm transition space-y-2 ${
                  isFieldLocked('transferCharges')
                    ? 'bg-slate-100/90 border-slate-300'
                    : 'bg-white border-purple-100 hover:border-purple-300'
                }`}>
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <label className="text-sm font-extrabold text-slate-800 flex items-center space-x-2">
                      <span className={`w-3 h-3 rounded-full ${isFieldLocked('transferCharges') ? 'bg-slate-400' : 'bg-purple-600'}`}></span>
                      <span>4. Transfer Charges</span>
                    </label>
                    <div className="flex items-center space-x-2">
                      {editingReceiptId && isFieldLocked('transferCharges') ? (
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-300 px-2 py-0.5 rounded-full flex items-center space-x-1">
                          <Lock className="w-2.5 h-2.5" />
                          <span>Locked (Edited once)</span>
                        </span>
                      ) : editingReceiptId ? (
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full flex items-center space-x-1">
                          <Clock className="w-2.5 h-2.5" />
                          <span>1 Edit Allowed</span>
                        </span>
                      ) : null}
                      {numTransfer > 0 && (
                        <span className="text-xs font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">
                          {formatPKR(numTransfer)}
                        </span>
                      )}
                    </div>
                  </div>

                  {editingReceiptId && (amountAudit.transferCharges?.addedDate || amountAudit.transferCharges?.editedDate) && (
                    <div className="text-[10px] text-slate-500 font-medium">
                      {amountAudit.transferCharges?.addedDate && <span>Added: {formatDate(amountAudit.transferCharges.addedDate)}</span>}
                      {amountAudit.transferCharges?.editedDate && (
                        <span className="text-blue-700 font-bold ml-2">• Edited: {formatDate(amountAudit.transferCharges.editedDate)}</span>
                      )}
                    </div>
                  )}

                  <div className="relative">
                    <span className="absolute left-3.5 top-3 text-xs font-black text-slate-500 bg-slate-200/80 px-2 py-0.5 rounded">
                      PKR
                    </span>
                    <input
                      type="text"
                      placeholder="e.g. 75,000"
                      disabled={isFieldLocked('transferCharges')}
                      readOnly={isFieldLocked('transferCharges')}
                      value={transferCharges}
                      onChange={(e) => {
                        if (isFieldLocked('transferCharges')) return;
                        setTransferCharges(e.target.value.replace(/[^0-9]/g, ''));
                      }}
                      className={`w-full border-2 rounded-xl pl-16 pr-4 py-3 text-base sm:text-lg font-mono font-black transition ${
                        isFieldLocked('transferCharges')
                          ? 'bg-slate-200/60 border-slate-300 text-slate-500 cursor-not-allowed'
                          : 'bg-slate-50/70 border-slate-300 text-purple-900 focus:outline-none focus:border-purple-600 focus:bg-white focus:ring-3 focus:ring-purple-100'
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* 5. Other Charges (Manual / Multi-item dynamic list) */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border-2 border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="w-3 h-3 rounded-full bg-slate-600"></span>
                    <label className="text-sm font-extrabold text-slate-900">
                      5. Other Charges (Manual / Optional)
                    </label>
                    <span className="text-xs text-slate-400 font-medium">Add multiple charges if applicable</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddOtherCharge}
                    className="flex items-center space-x-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-300 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Add Other Charge</span>
                  </button>
                </div>

                {otherCharges.length === 0 ? (
                  <div className="bg-slate-50 rounded-xl p-3 text-center text-xs text-slate-400 border border-dashed border-slate-300">
                    No additional charges added. Click <span className="font-bold text-blue-600">+ Add Other Charge</span> to add utility, documentation, or custom fees.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {otherCharges.map((item, idx) => (
                      <div key={item.id} className="flex items-center space-x-2.5 bg-slate-50/80 p-2.5 rounded-xl border border-slate-200">
                        <span className="text-xs font-bold text-slate-500 shrink-0 w-6 text-center">#{idx + 1}</span>
                        <input
                          type="text"
                          placeholder="Charge Title / Description (e.g. Utility Charges / Legal Fees)"
                          value={item.title}
                          onChange={(e) => handleOtherChargeChange(item.id, 'title', e.target.value)}
                          className="flex-1 bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-blue-500 font-medium"
                        />
                        <div className="relative w-44 sm:w-56 shrink-0">
                          <span className="absolute left-3 top-2.5 text-xs font-bold text-slate-400">PKR</span>
                          <input
                            type="text"
                            placeholder="Amount"
                            value={item.amount}
                            onChange={(e) => handleOtherChargeChange(item.id, 'amount', e.target.value)}
                            className="w-full bg-white border border-slate-300 rounded-xl pl-12 pr-3 py-2.5 text-sm sm:text-base font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveOtherCharge(item.id)}
                          title="Remove charge"
                          className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-xl transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Additional Amounts / Payments Section (+ Add Amount) - ONLY IN EDIT MODE */}
              {editingReceiptId && (
                <div className="bg-white rounded-2xl p-4 sm:p-5 border-2 border-emerald-300 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-emerald-100">
                    <div className="flex items-center space-x-2">
                      <span className="w-3 h-3 rounded-full bg-emerald-600"></span>
                      <div>
                        <label className="text-sm font-extrabold text-slate-900 block">
                          Additional Amounts (+ Add Amount)
                        </label>
                        <span className="text-xs text-slate-500">
                          Adds directly to the Total Deal Amount (each can be edited once, then locked)
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddAdditionalPayment}
                      className="flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer shadow-sm self-start sm:self-auto"
                    >
                      <Plus className="w-4 h-4" />
                      <span>+ Add Amount</span>
                    </button>
                  </div>

                  {additionalPayments.length === 0 ? (
                    <div className="bg-emerald-50/50 rounded-xl p-3.5 text-center text-xs text-slate-500 border border-dashed border-emerald-200">
                      No additional amounts added yet. Click <span className="font-bold text-emerald-700">+ Add Amount</span> to record subsequent payments, installments, or adjustments.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {additionalPayments.map((p, idx) => {
                        const isLocked = false;
                        return (
                          <div
                            key={p.id}
                            className={`p-3.5 rounded-xl border-2 transition space-y-3 ${
                              isLocked
                                ? 'bg-slate-100/90 border-slate-300'
                                : 'bg-emerald-50/40 border-emerald-200'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-slate-200">
                              <div className="flex items-center space-x-2">
                                <span className="text-xs font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                                  Amount #{idx + 1}
                                </span>
                                {isLocked ? (
                                  <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-300 px-2 py-0.5 rounded-full flex items-center space-x-1">
                                    <Lock className="w-2.5 h-2.5" />
                                    <span>Locked (Edited once)</span>
                                  </span>
                                ) : !p.isNew ? (
                                  <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full flex items-center space-x-1">
                                    <Clock className="w-2.5 h-2.5" />
                                    <span>1 Edit Allowed</span>
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center space-x-1">
                                    <span>New Payment</span>
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center space-x-3 text-[10px] text-slate-500 font-medium">
                                <span>Added: {formatDate(p.addedDate || date)}</span>
                                {p.editedDate && (
                                  <span className="text-blue-700 font-bold">• Edited: {formatDate(p.editedDate)}</span>
                                )}
                                {!isLocked && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveAdditionalPayment(p.id)}
                                    title="Remove this additional amount"
                                    className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                              <div className="sm:col-span-5">
                                <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                                  Payment Title / Head
                                </label>
                                <input
                                  type="text"
                                  placeholder="e.g. 2nd Installment / Remaining Token"
                                  value={p.title}
                                  disabled={isLocked}
                                  readOnly={isLocked}
                                  onChange={(e) => handleAdditionalPaymentChange(p.id, 'title', e.target.value)}
                                  className={`w-full rounded-xl px-3 py-2 text-xs font-semibold ${
                                    isLocked
                                      ? 'bg-slate-200/60 border border-slate-300 text-slate-500'
                                      : 'bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500'
                                  }`}
                                />
                              </div>

                              <div className="sm:col-span-4">
                                <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                                  Amount <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                  <span className="absolute left-2.5 top-2 text-[10px] font-bold text-slate-500 bg-slate-200 px-1.5 py-0.5 rounded">
                                    PKR
                                  </span>
                                  <input
                                    type="text"
                                    placeholder="e.g. 100,000"
                                    value={p.amount}
                                    disabled={isLocked}
                                    readOnly={isLocked}
                                    onChange={(e) => handleAdditionalPaymentChange(p.id, 'amount', e.target.value)}
                                    className={`w-full rounded-xl pl-12 pr-3 py-2 text-sm font-mono font-black ${
                                      isLocked
                                        ? 'bg-slate-200/60 border border-slate-300 text-slate-500 cursor-not-allowed'
                                        : 'bg-white border border-emerald-400 text-emerald-950 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100'
                                    }`}
                                  />
                                </div>
                              </div>

                              <div className="sm:col-span-3">
                                <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">
                                  Payment Mode
                                </label>
                                <select
                                  value={p.paymentMode || 'Cash'}
                                  disabled={isLocked}
                                  onChange={(e) => handleAdditionalPaymentChange(p.id, 'paymentMode', e.target.value)}
                                  className={`w-full rounded-xl px-2.5 py-2 text-xs font-bold cursor-pointer ${
                                    isLocked
                                      ? 'bg-slate-200/60 border border-slate-300 text-slate-500'
                                      : 'bg-white border border-slate-300 text-slate-800 focus:outline-none focus:border-emerald-500'
                                  }`}
                                >
                                  <option value="Cash">Cash</option>
                                  <option value="Cheque">Cheque</option>
                                  <option value="Online / Bank Transfer">Online / Bank Transfer</option>
                                  <option value="Pay Order / Demand Draft">Pay Order</option>
                                </select>
                              </div>
                            </div>

                            {p.paymentMode && p.paymentMode !== 'Cash' && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-200/60">
                                <input
                                  type="text"
                                  placeholder="Cheque / Ref / Trx #"
                                  value={p.chequeOrRefNo || ''}
                                  disabled={isLocked}
                                  readOnly={isLocked}
                                  onChange={(e) => handleAdditionalPaymentChange(p.id, 'chequeOrRefNo', e.target.value)}
                                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-500 font-mono"
                                />
                                <input
                                  type="text"
                                  placeholder="Bank Name (e.g. Meezan, HBL)"
                                  value={p.bankName || ''}
                                  disabled={isLocked}
                                  readOnly={isLocked}
                                  onChange={(e) => handleAdditionalPaymentChange(p.id, 'bankName', e.target.value)}
                                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Items 6, 7, 8: Prominent Deal Calculation Cards - Stacked Vertically for Crystal Clear View */}
              <div className="bg-gradient-to-r from-blue-50 via-slate-50 to-emerald-50 border-2 border-blue-300 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
                <div className="space-y-3.5">
                  {/* Card 6: Total Amount */}
                  <div className="bg-white rounded-2xl p-4 sm:p-5 border-2 border-slate-300 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="w-3 h-3 rounded-full bg-blue-600"></span>
                        <span className="text-sm sm:text-base font-extrabold text-slate-800 uppercase tracking-wider">
                          6. Total Amount
                        </span>
                        {numAdditionalPaymentsTotal > 0 && (
                          <span className="text-xs font-mono font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                            + Additional: {formatPKR(numAdditionalPaymentsTotal)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Down Payment + Own / Profit + Commission + Transfer Charges + Other Charges {numAdditionalPaymentsTotal > 0 ? `+ Additional (${formatPKR(numAdditionalPaymentsTotal)})` : ''}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono tracking-tight">
                        {formatPKR(totalDealAmount)}
                      </div>
                    </div>
                  </div>

                  {/* Card 7: Received Amount (User / Cashier Input) - Extra Prominent & Full Width */}
                  <div className={`rounded-2xl p-4 sm:p-5 border-3 shadow-md transition space-y-2 ${
                    isFieldLocked('receivedAmount')
                      ? 'bg-slate-100 border-slate-300'
                      : 'bg-white border-emerald-500 ring-3 ring-emerald-100'
                  }`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <span className={`w-3 h-3 rounded-full ${isFieldLocked('receivedAmount') ? 'bg-slate-400' : 'bg-emerald-500 animate-pulse'}`}></span>
                        <span className="text-sm sm:text-base font-black text-emerald-950 uppercase tracking-wider">
                          7. Received Amount <span className="text-red-500">*</span>
                        </span>
                        <span className="text-xs font-bold text-white bg-emerald-600 px-3 py-0.5 rounded-full">
                          Cashier Input
                        </span>
                        {editingReceiptId && isFieldLocked('receivedAmount') ? (
                          <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-300 px-2 py-0.5 rounded-full flex items-center space-x-1">
                            <Lock className="w-2.5 h-2.5" />
                            <span>Locked (Edited once)</span>
                          </span>
                        ) : editingReceiptId ? (
                          <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full flex items-center space-x-1">
                            <Clock className="w-2.5 h-2.5" />
                            <span>1 Edit Allowed</span>
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center space-x-3">
                        {numReceivedAmount > 0 && (
                          <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
                            Received: {formatPKR(numReceivedAmount)}
                          </span>
                        )}
                        <span className="text-xs text-emerald-700 font-semibold">
                          Amount received from client
                        </span>
                      </div>
                    </div>

                    {editingReceiptId && (amountAudit.receivedAmount?.addedDate || amountAudit.receivedAmount?.editedDate) && (
                      <div className="text-[10px] text-slate-500 font-medium">
                        {amountAudit.receivedAmount?.addedDate && <span>Added: {formatDate(amountAudit.receivedAmount.addedDate)}</span>}
                        {amountAudit.receivedAmount?.editedDate && (
                          <span className="text-blue-700 font-bold ml-2">• Edited: {formatDate(amountAudit.receivedAmount.editedDate)}</span>
                        )}
                      </div>
                    )}

                    <div className="relative">
                      <span className="absolute left-4 top-3.5 text-xs font-black text-white bg-emerald-600 px-2.5 py-1 rounded shadow-xs">
                        PKR
                      </span>
                      <input
                        type="text"
                        placeholder="e.g. 500,000"
                        disabled={isFieldLocked('receivedAmount')}
                        readOnly={isFieldLocked('receivedAmount')}
                        value={receivedAmount}
                        onChange={(e) => {
                          if (isFieldLocked('receivedAmount')) return;
                          setReceivedAmount(e.target.value.replace(/[^0-9]/g, ''));
                        }}
                        className={`w-full border-2 rounded-xl pl-20 pr-4 py-3 sm:py-3.5 text-2xl sm:text-3xl font-mono font-black transition ${
                          isFieldLocked('receivedAmount')
                            ? 'bg-slate-200/60 border-slate-300 text-slate-500 cursor-not-allowed'
                            : 'bg-emerald-50/40 border-emerald-500 text-emerald-950 focus:outline-none focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-200'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Card 8: Remaining Balance or Advance / Excess Amount */}
                  {isReceivedExceedingTotal ? (
                    <div className="bg-blue-50/70 rounded-2xl p-4 sm:p-5 border-2 border-blue-400 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="w-3 h-3 rounded-full bg-blue-600 animate-pulse"></span>
                          <span className="text-sm sm:text-base font-extrabold text-blue-950 uppercase tracking-wider">
                            8. Advance / Excess Amount
                          </span>
                          <span className="text-[11px] font-bold text-white bg-blue-600 px-2.5 py-0.5 rounded-full">
                            Surplus / Advance
                          </span>
                        </div>
                        <p className="text-xs text-blue-700 mt-1 font-medium">
                          Received Amount exceeds Total Deal Amount by {formatPKR(excessReceivedAmount)}
                        </p>
                      </div>
                      <div className="text-left sm:text-right">
                        <div className="text-2xl sm:text-3xl font-black text-blue-700 font-mono tracking-tight">
                          +{formatPKR(excessReceivedAmount)}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className={`bg-white rounded-2xl p-4 sm:p-5 border-2 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      remainingBalance > 0 ? 'border-red-300' : 'border-emerald-300'
                    }`}>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className={`w-3 h-3 rounded-full ${remainingBalance > 0 ? 'bg-red-500' : 'bg-emerald-500'}`}></span>
                          <span className={`text-sm sm:text-base font-extrabold uppercase tracking-wider ${
                            remainingBalance > 0 ? 'text-red-900' : 'text-emerald-900'
                          }`}>
                            8. {remainingBalance > 0 ? 'Remaining Balance' : 'Balance Cleared'}
                          </span>
                          {remainingBalance === 0 && (
                            <span className="text-[11px] font-bold text-white bg-emerald-600 px-2.5 py-0.5 rounded-full">
                              Fully Cleared
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {remainingBalance > 0
                            ? 'Total Deal Amount minus Total Received Amount'
                            : 'All payments fully settled against Total Deal Amount'}
                        </p>
                      </div>
                      <div className="text-left sm:text-right">
                        <div className={`text-2xl sm:text-3xl font-black font-mono tracking-tight ${
                          remainingBalance > 0 ? 'text-red-600' : 'text-emerald-700'
                        }`}>
                          {formatPKR(remainingBalance)}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Warning banner if Received exceeds Total */}
                  {isReceivedExceedingTotal && (
                    <div className="bg-amber-50 border-2 border-amber-400 rounded-xl p-3 flex items-center justify-between gap-2 text-amber-950 text-xs font-semibold shadow-xs">
                      <div className="flex items-center space-x-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>
                          Notice: Received Amount exceeds Total Deal Amount by <strong className="font-mono font-bold text-amber-900">{formatPKR(excessReceivedAmount)}</strong> (Advance / Surplus Payment).
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Amount in Words */}
                <div className="bg-white rounded-2xl p-4 border border-emerald-200 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span>Amount in Words:</span>
                    </span>
                    <span className="text-xs text-emerald-700 font-bold">Auto-converted for Received Amount</span>
                  </div>
                  <input
                    type="text"
                    value={amountInWords}
                    onChange={(e) => setAmountInWords(e.target.value)}
                    placeholder="Auto-converts into English words"
                    className="w-full bg-slate-50 border border-emerald-300 rounded-xl px-4 py-2.5 text-sm sm:text-base text-slate-900 font-bold italic focus:outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* Payment Mode and Bank Instrument Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Mode
                  </label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500 font-bold cursor-pointer"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Online / Bank Transfer">Online / Bank Transfer</option>
                    <option value="Pay Order / Demand Draft">Pay Order / Demand Draft</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cheque / Ref / Trx #
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. CHQ-928491 or TRX-82910"
                    value={chequeOrRefNo}
                    onChange={(e) => setChequeOrRefNo(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bank Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Meezan Bank, HBL"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Received By Dropdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-blue-900 mb-1">
                    Received By / Cashier <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={receivedBy}
                    onChange={(e) => setReceivedBy(e.target.value)}
                    className="w-full bg-blue-50/70 border border-blue-300 rounded-xl px-3 py-2 text-xs font-bold text-blue-900 focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="Imran Khan">Imran Khan</option>
                    <option value="Usman Khalid">Usman Khalid</option>
                    <option value="Mian Attique">Mian Attique</option>
                    <option value="Zeeshan Afzal">Zeeshan Afzal</option>
                    <option value="Other">Other</option>
                  </select>

                  {receivedBy === 'Other' && (
                    <input
                      type="text"
                      placeholder="Type officer name..."
                      value={customCashier}
                      onChange={(e) => setCustomCashier(e.target.value)}
                      className="mt-2 w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-blue-900 mb-1 flex items-center justify-between">
                    <span className="flex items-center space-x-1.5">
                      <Calendar className="w-3.5 h-3.5 text-blue-600" />
                      <span>Next Due Date</span>
                    </span>
                    {nextDueDate && (
                      <button
                        type="button"
                        onClick={() => setNextDueDate('')}
                        className="text-[10px] text-slate-400 hover:text-red-500 font-normal"
                      >
                        Clear
                      </button>
                    )}
                  </label>
                  <input
                    type="date"
                    value={nextDueDate}
                    onChange={(e) => setNextDueDate(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Remarks / Notes Field */}
              <div className="pt-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Remarks / Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Next installment due on 10th or cheque clearance note"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Action Buttons Toolbar with Printer Detection */}
            <div className="pt-3 border-t border-slate-200 space-y-3">
              {/* Printer Status Banner & Mode Switcher */}
              <div className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  {printers.length > 0 && (
                    <div className="flex items-center space-x-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="font-bold text-slate-700">Printer:</span>
                      <select
                        value={selectedPrinter}
                        onChange={(e) => {
                          const prn = e.target.value;
                          setSelectedPrinter(prn);
                          if (isMonoPrinter(prn)) setPrintMode('bw');
                        }}
                        className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 font-bold text-blue-900 text-xs focus:outline-none focus:border-blue-500 cursor-pointer max-w-[150px] truncate"
                      >
                        {printers.map((prn) => (
                          <option key={prn.name} value={prn.name}>
                            {prn.name} {prn.isDefault ? '(Default)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Print Mode Toggle */}
                  <div className="flex items-center bg-slate-200/90 p-0.5 rounded-lg border border-slate-300">
                    <button
                      type="button"
                      onClick={() => setPrintMode('color')}
                      title="Color Mode: Vibrant Citi Stone theme for color printers"
                      className={`px-2.5 py-1 text-xs font-bold rounded-md transition cursor-pointer ${
                        printMode === 'color'
                          ? 'bg-white text-blue-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      🎨 Color
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintMode('bw')}
                      title="Black & White Mode: High-contrast, razor-sharp on HP LaserJet"
                      className={`px-2.5 py-1 text-xs font-bold rounded-md transition cursor-pointer ${
                        printMode === 'bw'
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      🖨️ B&W (LaserJet)
                    </button>
                  </div>
                </div>

                <span className="text-[11px] text-slate-600 font-medium">
                  {printMode === 'bw' ? '⚡ High-Contrast Black & White' : '✨ Branded Color Profile'}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
                {/* Primary: Save / Download PDF directly */}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveReceipt('pdf')}
                  className="flex-1 min-w-[200px] flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-3 px-4 rounded-xl shadow-md transition disabled:opacity-50 cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  <span>{saving ? 'Generating PDF...' : (isElectron ? 'Save PDF Receipt' : 'Download PDF Slip')}</span>
                </button>

                {/* Electron Direct Print */}
                {isElectron && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveReceipt('direct')}
                    title={selectedPrinter ? `Print directly to ${selectedPrinter}` : 'Direct Print'}
                    className="flex-1 min-w-[180px] flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-3 px-4 rounded-xl shadow-md transition disabled:opacity-50 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>
                      {saving
                        ? 'Processing...'
                        : selectedPrinter
                        ? `Save & Print (${selectedPrinter})`
                        : 'Save & Direct Print'}
                    </span>
                  </button>
                )}

                {/* Print Dialog */}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveReceipt('dialog')}
                  title="Open Print Dialog"
                  className="flex items-center justify-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs py-3 px-4 rounded-xl border border-slate-300 transition disabled:opacity-50 cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-slate-600" />
                  <span>Print</span>
                </button>
              </div>
            </div>

          </div>

          {/* Right: Live Slip Preview (5 Cols) */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 sticky top-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
              <div className="flex items-center space-x-2">
                <Eye className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                  Live Slip Preview
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${printMode === 'bw' ? 'bg-slate-900 text-white' : 'bg-blue-100 text-blue-800'}`}>
                  {printMode === 'bw' ? '🖨️ B&W Mode' : '🎨 Color Mode'}
                </span>
              </div>
              <span className="text-[10px] text-slate-500 font-medium">
                *Standard Full A4 Page Slip
              </span>
            </div>

            {/* Scaled Render of the receipt slip */}
            <div className="bg-white rounded-xl p-3.5 text-slate-900 text-[11px] shadow-sm border border-slate-300 overflow-hidden">
              {/* Header */}
              <div className="flex items-center border-b-2 border-[#0d5cb6] pb-2 mb-2">
                <div className="w-12 h-12 mr-2.5 flex items-center justify-center shrink-0">
                  <img src={LOGO_TRANSPARENT_BASE64} alt="Citi Stone" className="w-full h-full object-contain" />
                </div>
                <div>
                  <div className="font-extrabold text-sm text-[#0d5cb6] leading-tight">
                    {settings.companyName || 'CITI STONE'}
                  </div>
                  <div className="text-[9px] font-bold text-slate-700 tracking-wider uppercase">
                    {settings.subTitle || 'PROPERTIES & CONSTRUCTION'}
                  </div>
                  <div className="text-[7.5px] text-slate-500 leading-tight mt-0.5 space-y-0.5">
                    {(() => {
                      const oList = Array.isArray(settings?.offices) && settings.offices.length > 0
                        ? settings.offices.map(o => (typeof o === 'string' ? o : o.address || '').trim()).filter(Boolean)
                        : [settings?.office1, settings?.office2, settings?.office3].map(o => (o || '').trim()).filter(Boolean);
                      const finalOffices = oList.length > 0 ? oList : [
                        'Etihad Town Phase II, Main Boulevard, Citi Stone',
                        '34-E Commercial Plaza, Etihad Town Phase 1, 3rd Floor, Citi Stone'
                      ];
                      return finalOffices.map((addr, idx) => (
                        <div key={idx} className="truncate">📍 <strong>Office {idx + 1}:</strong> {addr}</div>
                      ));
                    })()}
                    {(() => {
                      const pList = [settings?.phone1, settings?.phone2, settings?.phone3]
                        .map((p) => (p || '').trim())
                        .filter(Boolean);
                      const displayPhones = pList.length > 0 ? pList.join(' | ') : (settings?.phone1 || '0309-0009200');
                      return (
                        <>
                          <div className="truncate">📞 {displayPhones} {settings?.email ? `| ✉️ ${settings.email}` : ''}</div>
                          {settings?.website && <div className="truncate font-semibold text-blue-700">🌐 {settings.website}</div>}
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Meta */}
              <div className="bg-slate-50 p-1.5 rounded-lg flex justify-between items-center text-[10px] font-bold mb-2 border border-slate-200">
                <div>Receipt: <span className="text-blue-700 font-mono">{receiptNumber}</span></div>
                <div>Phase: <span className="text-blue-800">{phase}</span></div>
                <span className="bg-blue-600 text-white text-[8px] px-1.5 py-0.5 rounded font-extrabold">
                  CUSTOMER COPY
                </span>
              </div>

              {/* Client & Unit details */}
              <div className="space-y-1 mb-2 bg-slate-50 p-2 rounded-lg border border-slate-200 text-[10px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">Client Name:</span>
                  <span className="font-bold text-slate-900">{clientName || 'Walk-in Client'}</span>
                </div>
                {clientFatherName && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Father/Husband:</span>
                    <span>{clientFatherName}</span>
                  </div>
                )}
                {clientPhone && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Phone:</span>
                    <span className="font-mono">{clientPhone}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-1 mt-1">
                  <span className="text-slate-500">Plot #:</span>
                  <span className="font-bold text-blue-900">
                    {unitNumber ? `${unitNumber}${block ? ` (${block})` : ''}` : (block || '-')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Category & Size:</span>
                  <span className="font-semibold text-slate-800">{category} Plot • {size || '5 Marla'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Purpose:</span>
                  <span className="font-semibold text-slate-800">{combinedPaymentFor} ({paymentMode})</span>
                </div>
                {nextDueDate && (
                  <div className="flex justify-between text-blue-900 font-bold border-t border-slate-200 pt-1 mt-1">
                    <span className="text-blue-700">Next Due Date:</span>
                    <span>📅 {formatDate(nextDueDate)}</span>
                  </div>
                )}
                {notes && (
                  <div className="flex justify-between text-slate-600 text-[9.5px] pt-0.5">
                    <span className="text-slate-400">Remarks:</span>
                    <span className="truncate max-w-[180px]">{notes}</span>
                  </div>
                )}
              </div>

              {/* Itemized Breakdown in Preview */}
              {paymentItems.length > 0 && (
                <div className="mb-2 bg-white p-2 rounded-lg border border-blue-200 text-[9.5px] space-y-1">
                  <div className="text-[8.5px] font-bold text-blue-900 uppercase tracking-wider border-b border-blue-100 pb-0.5">
                    Deal Breakdown:
                  </div>
                  {paymentItems.map((item) => (
                    <div key={item.id} className="flex justify-between items-center text-slate-700">
                      <div>
                        <span className="font-semibold">{item.name}:</span>
                        {item.editedDate ? (
                          <div className="text-[7.5px] text-blue-700 font-bold">
                            Added: {formatDate(item.addedDate || date)} • Edited: {formatDate(item.editedDate)}
                          </div>
                        ) : (item.isAdditional && item.addedDate ? (
                          <div className="text-[7.5px] text-emerald-700 font-bold">
                            Added on: {formatDate(item.addedDate)}
                          </div>
                        ) : null)}
                      </div>
                      <span className="font-bold text-blue-900 font-mono">{formatPKR(item.amount)}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Deal Financial Summary Box */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-2.5 mb-2 text-[10px]">
                <div className="flex justify-between text-xs font-bold text-slate-900">
                  <span>Received Amount:</span>
                  <span className="text-emerald-700 font-mono text-sm">{formatPKR(totalCollectedAmount)}</span>
                </div>
                <div className="text-[9px] text-slate-600 italic mt-0.5 font-medium">
                  "{amountInWords || (totalCollectedAmount > 0 ? numberToWordsPakistani(totalCollectedAmount) : 'Zero Rupees Only')}"
                </div>

                <div className="grid grid-cols-3 gap-1 mt-2 pt-1.5 border-t border-blue-200 text-[8.5px] text-center font-mono">
                  <div className="border-r border-blue-200 pr-1">
                    <span className="text-slate-500 block text-[7px] uppercase font-bold">Total Deal</span>
                    <span className="font-extrabold text-slate-800">{formatPKR(totalDealAmount)}</span>
                  </div>
                  <div className="border-r border-blue-200 pr-1">
                    <span className="text-slate-500 block text-[7px] uppercase font-bold">Received</span>
                    <span className="font-extrabold text-emerald-700">{formatPKR(totalCollectedAmount)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[7px] uppercase font-bold">Remaining</span>
                    <span className="font-extrabold text-red-600">{formatPKR(remainingBalance)}</span>
                  </div>
                </div>
              </div>

              {/* Signatures */}
              <div className="flex justify-between items-end pt-3 text-[9px] text-slate-500">
                <div className="text-center">
                  <div className="w-24 border-b border-slate-400 mb-0.5"></div>
                  <span>Client Signature</span>
                </div>
                <div className="text-center">
                  <div className="font-bold text-slate-800 text-[9px]">{activeCashierName}</div>
                  <div className="w-24 border-b border-slate-400 mb-0.5"></div>
                  <span>Cashier / Officer</span>
                </div>
              </div>

              {/* Court Validity Disclaimer */}
              <div className="mt-2 pt-1 border-t border-slate-200 text-center text-[7.5px] text-slate-500 italic">
                * Note: This payment slip is an internal account voucher only and is NOT valid in a court of law.
              </div>

              {/* Bottom Cut Line Note */}
              <div className="mt-2 pt-1 border-t border-dashed border-slate-400 text-center text-[8.5px] text-slate-400 font-semibold tracking-wider">
                ✂ CUT HERE (DUPLICATE OFFICE COPY PRINTS ON LOWER HALF)
              </div>
            </div>

            <div className="mt-3 text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1">
              <div>📍 <strong>Etihad Town Phase II</strong>: Main Boulevard, Citi Stone</div>
              <div>📍 <strong>Etihad Town Phase 1</strong>: 34-E Commercial Plaza, 3rd Floor</div>
            </div>
          </div>
        </div>

      {/* Success Modal */}
      {savedSuccessModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full shadow-2xl text-center space-y-4 text-slate-900 relative">
            {/* Top Close 'X' Button */}
            <button
              onClick={() => setSavedSuccessModal(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 transition cursor-pointer"
              title="Close (Stay on Current Slip)"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-16 h-16 bg-emerald-50 border border-emerald-200 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <FileCheck2 className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {savedSuccessModal.filePath ? 'Payment Slip PDF Saved!' : 'PDF Downloaded to Device!'}
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Receipt <strong className="text-blue-700">{savedSuccessModal.receiptNumber}</strong> for{' '}
                <strong className="text-slate-900">{savedSuccessModal.clientName}</strong> of{' '}
                <strong className="text-emerald-700">{formatPKR(savedSuccessModal.amount)}</strong> is ready.
              </p>
              <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                No client data was saved on the portal.
              </p>
            </div>

            {(savedSuccessModal.filePath || savedSuccessModal.fileName) && (
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-left text-xs text-slate-700">
                <div className="text-[10px] text-slate-500 uppercase font-semibold">
                  {savedSuccessModal.filePath ? 'PDF Saved at:' : 'Downloaded File:'}
                </div>
                <div className="font-mono text-[11px] text-blue-700 break-all mt-0.5">
                  {savedSuccessModal.filePath || savedSuccessModal.fileName}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {isElectron && savedSuccessModal.filePath ? (
                <>
                  <button
                    onClick={() => openPathInSystem(savedSuccessModal.filePath)}
                    className="flex items-center justify-center space-x-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition shadow-xs cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open PDF</span>
                  </button>
                  <button
                    onClick={() => showItemInFolder(savedSuccessModal.filePath || settings.receiptFolder)}
                    className="flex items-center justify-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs py-2.5 px-3 rounded-xl border border-slate-300 transition cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-amber-600" />
                    <span>Show in Folder</span>
                  </button>
                </>
              ) : (
                <button
                  onClick={() => savedSuccessModal.html && saveReceiptPDF(savedSuccessModal.html, savedSuccessModal.meta)}
                  className="sm:col-span-2 flex items-center justify-center space-x-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition shadow-xs cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  <span>Download PDF Again</span>
                </button>
              )}
            </div>

            <button
              onClick={() => {
                setSavedSuccessModal(null);
                handleClearForm();
              }}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold py-2.5 rounded-xl transition cursor-pointer"
            >
              Create Another Slip
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
