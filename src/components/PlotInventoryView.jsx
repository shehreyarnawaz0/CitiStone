import React, { useState, useMemo } from 'react';
import {
  Layers,
  Search,
  Plus,
  Receipt,
  Edit2,
  Trash2,
  Download,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  Clock,
  FileSpreadsheet
} from 'lucide-react';
import { formatPKR, formatDate } from '../utils/formatters';
import { exportCSVToFile, openPathInSystem } from '../utils/storage';
import { CITI_STONE_PHASES } from '../utils/constants';

export default function PlotInventoryView({
  data,
  onSaveData,
  onOpenPlotModal,
  onEditPlot,
  onNavigateToNewReceipt,
  onNotify
}) {
  const plots = data?.plotInventory || [];

  const [searchTerm, setSearchTerm] = useState('');
  const [filterPhase, setFilterPhase] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const filteredPlots = useMemo(() => {
    return plots.filter((p) => {
      const s = searchTerm.toLowerCase();
      const matchesSearch =
        !searchTerm ||
        (p.plotNumber || '').toLowerCase().includes(s) ||
        (p.customerName || '').toLowerCase().includes(s) ||
        (p.customerPhone || '').includes(s) ||
        (p.customerCnic || '').includes(s) ||
        (p.customerEmail || '').toLowerCase().includes(s) ||
        (p.block || '').toLowerCase().includes(s);

      const matchesPhase = filterPhase === 'ALL' || p.phase === filterPhase;
      const matchesStatus = filterStatus === 'ALL' || p.status === filterStatus;

      return matchesSearch && matchesPhase && matchesStatus;
    });
  }, [plots, searchTerm, filterPhase, filterStatus]);

  const totalValue = useMemo(() => {
    return filteredPlots.reduce((sum, p) => sum + Number(p.totalPrice || 0), 0);
  }, [filteredPlots]);

  const totalPaid = useMemo(() => {
    return filteredPlots.reduce((sum, p) => sum + Number(p.paidAmount || 0), 0);
  }, [filteredPlots]);

  const totalRemaining = Math.max(0, totalValue - totalPaid);

  const handleDeletePlot = async (plotId, plotNumber) => {
    if (!window.confirm(`Delete plot "${plotNumber}" from inventory?`)) return;
    const updated = plots.filter((p) => p.id !== plotId);
    const updatedDeletedIds = Array.from(new Set([...(data?.deletedPlotIds || []), plotId]));
    await onSaveData({
      ...data,
      plotInventory: updated,
      deletedPlotIds: updatedDeletedIds,
      updatedAt: new Date().toISOString(),
    });
    onNotify?.({
      type: 'info',
      message: `Plot ${plotNumber} removed from inventory.`,
    });
  };

  const handleExportCSV = async () => {
    if (plots.length === 0) {
      alert('Plot inventory is currently empty. Please add plots to export.');
      return;
    }

    const exportList = filteredPlots.length > 0 ? filteredPlots : plots;

    const headers = [
      'Plot Number',
      'Phase',
      'Block',
      'Size',
      'Category',
      'Customer Name',
      'Phone',
      'CNIC',
      'Email / Gmail',
      'Total Price (PKR)',
      'Booking Amount (PKR)',
      'Down Payment (PKR)',
      'Installments Paid (PKR)',
      'Other Charges (PKR)',
      'Total Paid (PKR)',
      'Remaining Balance (PKR)',
      'Status',
      'Notes / Remarks',
      'Created Date'
    ];

    const rows = exportList.map((p) => {
      const book = p.bookingAmount || 0;
      const down = p.downPayment || 0;
      const inst = p.installmentPaid !== undefined && p.installmentPaid !== null ? p.installmentPaid : (down ? Math.max(0, (p.paidAmount || 0) - down - book) : (p.paidAmount || 0));
      const other = p.otherCharges || p.possessionFee || p.transferFee || 0;
      const totalPaidVal = (p.paidAmount !== undefined && p.paidAmount !== null && p.paidAmount !== '') ? Number(p.paidAmount) : (Number(book) + Number(down) + Number(inst) + Number(other));
      return [
        `"${p.plotNumber}"`,
        `"${p.phase}"`,
        `"${p.block || ''}"`,
        `"${p.size || ''}"`,
        `"${p.category || ''}"`,
        `"${p.customerName || ''}"`,
        `"${p.customerPhone || ''}"`,
        `"${p.customerCnic || ''}"`,
        `"${p.customerEmail || ''}"`,
        p.totalPrice || 0,
        book,
        down,
        inst,
        other,
        totalPaidVal,
        p.remainingBalance || 0,
        `"${p.status}"`,
        `"${(p.notes || '').replace(/"/g, '""')}"`,
        `"${p.createdAt ? p.createdAt.split('T')[0] : ''}"`
      ];
    });

    // UTF-8 BOM (\uFEFF) ensures Excel opens Pakistani text & characters cleanly
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const dateStr = new Date().toISOString().split('T')[0];
    const fileName = `CitiStone_Plot_Inventory_${dateStr}.csv`;

    const res = await exportCSVToFile(csvContent, fileName);
    if (res && res.success) {
      onNotify?.({
        type: 'success',
        message: 'Plot Inventory CSV downloaded & saved!',
        sub: res.filePath || 'Saved to Downloads folder',
      });
      if (res.filePath) {
        openPathInSystem(res.filePath);
      }
    } else if (res && !res.canceled) {
      alert('Export CSV error: ' + (res.error || 'Failed to save file'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center space-x-2">
            <Layers className="w-5 h-5 text-blue-600" />
            <span>Plot Inventory</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your plots, allottee details, phone numbers, CNIC, emails, paid amounts and balances.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 transition"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={onOpenPlotModal}
            className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md transition"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Plot to Inventory</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Total Inventory Value</div>
          <div className="text-xl font-extrabold text-slate-900 mt-1">{formatPKR(totalValue)}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">{filteredPlots.length} registered plots</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Total Amount Received</div>
          <div className="text-xl font-extrabold text-emerald-600 mt-1">{formatPKR(totalPaid)}</div>
          <div className="text-[11px] text-emerald-600/80 mt-0.5">
            {totalValue > 0 ? Math.round((totalPaid / totalValue) * 100) : 0}% recovery
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Remaining Receivables</div>
          <div className="text-xl font-extrabold text-red-600 mt-1">{formatPKR(totalRemaining)}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Outstanding installment balance</div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-3 items-center justify-between shadow-xs">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by plot #, customer name, phone, CNIC, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center space-x-2 w-full md:w-auto">
          <select
            value={filterPhase}
            onChange={(e) => setFilterPhase(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 font-bold focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="ALL">All Phases</option>
            {CITI_STONE_PHASES.map((ph) => (
              <option key={ph} value={ph}>
                {ph}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Status</option>
            <option value="Booked">Booked</option>
            <option value="Available">Available</option>
            <option value="In Progress">In Progress</option>
            <option value="Transferred">Transferred</option>
          </select>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        {filteredPlots.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <Layers className="w-12 h-12 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-medium text-slate-600">No plots added to inventory yet.</p>
            <button
              onClick={onOpenPlotModal}
              className="mt-3 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl shadow-xs transition"
            >
              + Add First Plot
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-600 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Plot # & Size</th>
                  <th className="py-3 px-4">Phase & Block</th>
                  <th className="py-3 px-4">Customer Name</th>
                  <th className="py-3 px-4">Contact Info (Phone / CNIC / Email)</th>
                  <th className="py-3 px-4 text-right">Total Price</th>
                  <th className="py-3 px-4 text-right">Paid</th>
                  <th className="py-3 px-4 text-right">Balance</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPlots.map((plot) => (
                  <tr key={plot.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      <div className="text-sm text-blue-700 font-extrabold">{plot.plotNumber}</div>
                      <div className="text-[11px] text-slate-500 font-normal">{plot.size} • {plot.category}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{plot.phase}</div>
                      {plot.block && <div className="text-[11px] text-slate-500">{plot.block}</div>}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {plot.customerName || <span className="text-slate-400 italic font-normal">Available Plot</span>}
                    </td>
                    <td className="py-3.5 px-4 space-y-0.5 text-[11px]">
                      {plot.customerPhone && (
                        <div className="flex items-center space-x-1 text-slate-700 font-semibold">
                          <Phone className="w-3 h-3 text-emerald-600" />
                          <span>{plot.customerPhone}</span>
                        </div>
                      )}
                      {plot.customerCnic && (
                        <div className="text-slate-500 font-mono">
                          CNIC: {plot.customerCnic}
                        </div>
                      )}
                      {plot.customerEmail && (
                        <div className="flex items-center space-x-1 text-slate-500">
                          <Mail className="w-3 h-3 text-blue-500" />
                          <span>{plot.customerEmail}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-slate-900 font-mono">
                      {formatPKR(plot.totalPrice)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono">
                      <div className="font-bold text-emerald-700">{formatPKR(plot.paidAmount)}</div>
                      {(Boolean(plot.downPayment) || Boolean(plot.installmentPaid)) && (
                        <div className="text-[10px] text-slate-500 font-sans whitespace-nowrap">
                          {plot.downPayment ? `Down: ${formatPKR(plot.downPayment)}` : ''}
                          {plot.downPayment && plot.installmentPaid ? ' • ' : ''}
                          {plot.installmentPaid ? `Inst: ${formatPKR(plot.installmentPaid)}` : ''}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-red-600 font-mono">
                      {formatPKR(plot.remainingBalance)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        plot.status === 'Booked'
                          ? 'bg-blue-100 text-blue-800'
                          : plot.status === 'Available'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {plot.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center space-x-1.5">
                        <button
                          onClick={() => onNavigateToNewReceipt(plot)}
                          title="Generate Payment Slip for this Plot"
                          className="bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white px-2.5 py-1 rounded-lg text-xs font-bold transition border border-blue-200 flex items-center space-x-1"
                        >
                          <Receipt className="w-3 h-3" />
                          <span>Slip</span>
                        </button>
                        <button
                          onClick={() => onEditPlot(plot)}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 rounded-lg transition"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeletePlot(plot.id, plot.plotNumber)}
                          className="p-1.5 bg-red-50 hover:bg-red-600 text-red-600 hover:text-white rounded-lg transition"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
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

