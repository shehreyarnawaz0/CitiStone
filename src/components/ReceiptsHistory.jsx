import React, { useState, useMemo } from 'react';
import {
  Search,
  Download,
  Eye,
  FileText,
  ExternalLink,
  Trash2,
  Edit3,
  Lock
} from 'lucide-react';
import { formatPKR, formatDate } from '../utils/formatters';
import { openPathInSystem } from '../utils/storage';
import { canModifyReceipt } from '../utils/deviceIdentity';

export default function ReceiptsHistory({ data, onViewReceipt, onEditReceipt, onSaveData, onNotify }) {
  const receipts = data?.receipts || [];

  const [searchTerm, setSearchTerm] = useState('');
  const [filterPurpose, setFilterPurpose] = useState('ALL');
  const [filterPhase, setFilterPhase] = useState('ALL');

  // Strictly deduplicate receipts by normalized receiptNumber so duplicates can never appear in history
  const uniqueReceipts = useMemo(() => {
    const seen = new Set();
    const result = [];
    for (const r of (data?.receipts || [])) {
      const key = (r.receiptNumber || r.id || '').trim().toUpperCase();
      if (!key) continue;
      if (!seen.has(key)) {
        seen.add(key);
        result.push(r);
      }
    }
    return result;
  }, [data?.receipts]);

  const filteredReceipts = useMemo(() => {
    return uniqueReceipts.filter((r) => {
      const clientName = (r.clientName || '').toLowerCase();
      const receiptNo = (r.receiptNumber || '').toLowerCase();
      const unitNo = (r.unitNumber || '').toLowerCase();
      const refNo = (r.chequeOrRefNo || '').toLowerCase();
      const s = searchTerm.toLowerCase();

      const matchesSearch =
        !searchTerm ||
        clientName.includes(s) ||
        receiptNo.includes(s) ||
        unitNo.includes(s) ||
        refNo.includes(s);

      const matchesPurpose = filterPurpose === 'ALL' || r.paymentFor === filterPurpose;
      const matchesPhase = filterPhase === 'ALL' || r.phase === filterPhase;

      return matchesSearch && matchesPurpose && matchesPhase;
    });
  }, [uniqueReceipts, searchTerm, filterPurpose, filterPhase]);

  const totalFilteredAmount = useMemo(() => {
    return filteredReceipts.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  }, [filteredReceipts]);

  const handleExportCSV = () => {
    if (filteredReceipts.length === 0) return;

    const headers = [
      'Receipt Number',
      'Date',
      'Phase',
      'Client Name',
      'CNIC',
      'Phone',
      'Email',
      'Unit Number',
      'Payment For',
      'Period',
      'Payment Mode',
      'Cheque / Ref',
      'Bank',
      'Amount (PKR)',
      'Remaining Balance',
      'Received By',
      'Remarks',
    ];

    const rows = filteredReceipts.map((r) => [
      `"${r.receiptNumber}"`,
      `"${r.date}"`,
      `"${r.phase || ''}"`,
      `"${r.clientName || ''}"`,
      `"${r.clientCnic || ''}"`,
      `"${r.clientPhone || ''}"`,
      `"${r.clientEmail || ''}"`,
      `"${r.unitNumber || ''}"`,
      `"${r.paymentFor}"`,
      `"${r.installmentMonth || ''}"`,
      `"${r.paymentMode}"`,
      `"${r.chequeOrRefNo || ''}"`,
      `"${r.bankName || ''}"`,
      r.amount,
      r.remainingBalance || 0,
      `"${r.receivedBy || ''}"`,
      `"${(r.notes || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.href = encodedUri;
    link.download = `CitiStone_Payment_Slips_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    onNotify?.({
      type: 'success',
      message: 'Payment Slips exported to CSV!',
    });
  };

  const handleDeleteReceipt = async (receiptId) => {
    const target = receipts.find((r) => r.id === receiptId || r.receiptNumber === receiptId);
    if (target && !canModifyReceipt(target)) {
      alert('Permission Denied: Only the terminal that created this payment slip can delete it. Others can only view.');
      return;
    }
    if (!window.confirm('Are you sure you want to delete this payment slip record?')) return;
    const targetReceiptNo = (target?.receiptNumber || '').trim().toUpperCase();
    const updatedReceipts = receipts.filter((r) => {
      const matchId = r.id === receiptId;
      const matchNo = targetReceiptNo && (r.receiptNumber || '').trim().toUpperCase() === targetReceiptNo;
      return !matchId && !matchNo;
    });
    const updatedDeletedIds = Array.from(new Set([
      ...(data?.deletedReceiptIds || []),
      receiptId,
      target?.receiptNumber,
      targetReceiptNo
    ].filter(Boolean)));
    await onSaveData({
      ...data,
      receipts: updatedReceipts,
      deletedReceiptIds: updatedDeletedIds,
      updatedAt: new Date().toISOString(),
    });
    onNotify?.({
      type: 'info',
      message: 'Receipt deleted from database.',
    });
  };

  return (
    <div className="space-y-6 text-slate-900">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center space-x-2">
            <FileText className="w-5 h-5 text-blue-600" />
            <span>All Payment Slips</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Complete archive of client payment receipts. Re-print, open backend PDFs, or export to Excel.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="bg-slate-50 px-4 py-2 rounded-xl border border-slate-200 text-right">
            <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Filtered Amount</div>
            <div className="text-base font-extrabold text-emerald-700 font-mono">
              {formatPKR(totalFilteredAmount)}
            </div>
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 transition"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-3 items-center justify-between shadow-xs">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search receipt #, client name, plot #, cheque..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <select
            value={filterPhase}
            onChange={(e) => setFilterPhase(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Phases</option>
            <option value="Etihad Town Phase II">Etihad Town Phase II</option>
            <option value="Etihad Town Phase 1">Etihad Town Phase 1</option>
          </select>

          <select
            value={filterPurpose}
            onChange={(e) => setFilterPurpose(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Purposes</option>
            <option value="Monthly Installment">Monthly Installment</option>
            <option value="Down Payment">Down Payment</option>
            <option value="Token / Booking Advance">Token Money</option>
            <option value="Possession Fee">Possession Fee</option>
            <option value="Construction Milestone">Construction Milestone</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        {filteredReceipts.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <FileText className="w-12 h-12 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-medium text-slate-600">No payment slips found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-600 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Receipt #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Client Name</th>
                  <th className="py-3 px-4">Phase & Plot #</th>
                  <th className="py-3 px-4">Purpose</th>
                  <th className="py-3 px-4">Mode / Ref</th>
                  <th className="py-3 px-4">Received By</th>
                  <th className="py-3 px-4 text-right">Amount (PKR)</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredReceipts.map((rcpt) => (
                  <tr key={rcpt.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-4 font-mono font-extrabold text-blue-700">
                      {rcpt.receiptNumber}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                      {formatDate(rcpt.date)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{rcpt.clientName}</div>
                      {rcpt.clientPhone && <div className="text-[10px] text-slate-500">{rcpt.clientPhone}</div>}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{rcpt.phase || 'Phase II'}</div>
                      <div className="text-[11px] text-slate-500">{rcpt.unitNumber || '-'}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-medium border border-slate-200">
                        {rcpt.paymentFor}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-800">{rcpt.paymentMode}</div>
                      {rcpt.chequeOrRefNo && <div className="text-[10px] text-slate-500 font-mono">{rcpt.chequeOrRefNo}</div>}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-blue-800">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-bold text-slate-800">{rcpt.createdBy || rcpt.receivedBy || 'Authorized Officer'}</span>
                        {canModifyReceipt(rcpt) ? (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-full w-fit">
                            🟢 You Created
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-600 bg-slate-100 border border-slate-300 px-1.5 py-0.2 rounded-full w-fit flex items-center space-x-0.5">
                            <Lock className="w-2.5 h-2.5 inline mr-0.5" /> View Only
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-emerald-700 text-sm font-mono whitespace-nowrap">
                      {formatPKR(rcpt.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center space-x-1.5">
                        {canModifyReceipt(rcpt) && (
                          <button
                            onClick={() => onEditReceipt?.(rcpt)}
                            title="Edit Slip & Manage Amounts"
                            className="bg-amber-50 hover:bg-amber-600 text-amber-700 hover:text-white p-1.5 rounded-lg transition border border-amber-200 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          onClick={() => onViewReceipt(rcpt)}
                          title={canModifyReceipt(rcpt) ? "View & Print Slip" : "View & Print Slip (Read Only)"}
                          className="bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white p-1.5 rounded-lg transition border border-blue-200 flex items-center space-x-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {!canModifyReceipt(rcpt) && <span className="text-xs font-bold">View</span>}
                        </button>

                        {rcpt.pdfPath && (
                          <button
                            onClick={() => openPathInSystem(rcpt.pdfPath)}
                            title="Open Saved PDF"
                            className="bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white p-1.5 rounded-lg transition border border-emerald-200"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {canModifyReceipt(rcpt) && (
                          <button
                            onClick={() => handleDeleteReceipt(rcpt.id)}
                            title="Delete"
                            className="bg-red-50 hover:bg-red-600 text-red-600 hover:text-white p-1.5 rounded-lg transition border border-red-200"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
