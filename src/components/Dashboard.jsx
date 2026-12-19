import React from 'react';
import {
  TrendingUp,
  Receipt,
  Users,
  Layers,
  ArrowUpRight,
  Eye,
  CheckCircle2
} from 'lucide-react';
import { formatPKR, formatDate } from '../utils/formatters';

export default function Dashboard({ data, onNavigate, onViewReceipt }) {
  const receipts = data?.receipts || [];
  const clients = data?.clients || [];
  const plotInventory = data?.plotInventory || [];

  // Metrics
  const totalCollections = receipts.reduce((acc, r) => acc + (Number(r.amount) || 0), 0);
  
  // Total plot inventory value & dues
  const totalPlotValue = plotInventory.reduce((acc, p) => acc + (Number(p.totalPrice) || 0), 0);
  const totalPlotPaid = plotInventory.reduce((acc, p) => acc + (Number(p.paidAmount) || 0), 0);
  const totalOutstandingBalance = Math.max(0, totalPlotValue - totalPlotPaid);

  const availablePlots = plotInventory.filter((p) => (p.status || '').toLowerCase() === 'available').length;
  const bookedPlots = plotInventory.filter((p) => (p.status || '').toLowerCase() !== 'available').length;

  // Recent 6 receipts
  const recentReceipts = [...receipts]
    .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))
    .slice(0, 6);

  return (
    <div className="space-y-6 text-slate-900">
      {/* Top Welcome Banner in Soft Blue / Light Corporate Theme */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-900 text-white rounded-2xl p-6 sm:p-7 relative overflow-hidden shadow-sm">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-widest text-blue-200 font-bold mb-1">
              CITI STONE PROPERTIES & CONSTRUCTION
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Management Dashboard
            </h1>
            <p className="text-xs text-blue-100 mt-1 max-w-xl">
              Etihad Town (Phase I, II, III, IV, V, Premier Enclave & Sialkot) • Real-time payment slips, plot inventory, and recovery management.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate('new-receipt')}
              className="flex items-center space-x-2 bg-white hover:bg-slate-100 text-blue-800 font-bold text-xs px-4 py-2.5 rounded-xl shadow-md transition"
            >
              <Receipt className="w-4 h-4 text-blue-700" />
              <span>+ Create Payment Slip</span>
            </button>
            <button
              onClick={() => onNavigate('plot-inventory')}
              className="flex items-center space-x-2 bg-blue-600/60 hover:bg-blue-600 text-white font-semibold text-xs px-4 py-2.5 rounded-xl border border-blue-400/40 transition"
            >
              <Layers className="w-4 h-4" />
              <span>Plot Inventory</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Collections */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-blue-300 transition shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Total Collections</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-slate-900 tracking-tight font-mono">
            {formatPKR(totalCollections)}
          </div>
          <div className="mt-2 text-[11px] text-emerald-700 font-semibold flex items-center space-x-1">
            <CheckCircle2 className="w-3.5 h-3.5 inline" />
            <span>{receipts.length} verified payment slips</span>
          </div>
        </div>

        {/* Outstanding Receivables */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-amber-300 transition shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Outstanding Dues</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-amber-600 tracking-tight font-mono">
            {formatPKR(totalOutstandingBalance)}
          </div>
          <div className="mt-2 text-[11px] text-slate-500 font-medium">
            Across {plotInventory.length} plots in inventory
          </div>
        </div>

        {/* Total Plots in Inventory */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-blue-300 transition shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Plot Inventory</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-blue-700 tracking-tight font-mono">
            {plotInventory.length} <span className="text-sm font-semibold text-slate-600">Plots</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500 font-medium">
            {availablePlots} Available • {bookedPlots} Booked / Sold
          </div>
        </div>

        {/* Registered Clients */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-purple-300 transition shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Clients Directory</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-purple-700 tracking-tight font-mono">
            {clients.length} <span className="text-sm font-semibold text-slate-600">Clients</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500 font-medium">
            Active buyers & investors
          </div>
        </div>
      </div>

      {/* Quick Access Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div 
          onClick={() => onNavigate('plot-inventory')}
          className="bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl p-4 cursor-pointer transition flex items-center justify-between shadow-xs"
        >
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">{plotInventory.length} Plots in Inventory</div>
              <div className="text-xs text-slate-500">Across 5 Citi Stone Projects</div>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-400" />
        </div>

        <div 
          onClick={() => onNavigate('clients')}
          className="bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl p-4 cursor-pointer transition flex items-center justify-between shadow-xs"
        >
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">{clients.length} Registered Clients</div>
              <div className="text-xs text-slate-500">View client directory & details</div>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-400" />
        </div>

        <div 
          onClick={() => onNavigate('receipts')}
          className="bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl p-4 cursor-pointer transition flex items-center justify-between shadow-xs"
        >
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">{receipts.length} Payment Slips Issued</div>
              <div className="text-xs text-slate-500">Search, re-print & view PDFs</div>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-slate-400" />
        </div>
      </div>

      {/* Recent Receipts Section */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent Payment Slips</h2>
            <p className="text-xs text-slate-500">Latest received payments and instant slip access</p>
          </div>
          <button
            onClick={() => onNavigate('receipts')}
            className="text-xs text-blue-700 hover:text-blue-800 font-bold flex items-center space-x-1"
          >
            <span>View All Slips</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentReceipts.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <Receipt className="w-10 h-10 mx-auto text-slate-300 mb-2 opacity-50" />
            <p className="text-sm text-slate-600">No payment slips generated yet.</p>
            <button
              onClick={() => onNavigate('new-receipt')}
              className="mt-3 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl shadow-xs transition"
            >
              Generate First Slip
            </button>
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
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4 text-right">Amount (PKR)</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentReceipts.map((rcpt) => (
                  <tr key={rcpt.id} className="hover:bg-slate-50 transition">
                    <td className="py-3.5 px-4 font-mono font-extrabold text-blue-700">
                      {rcpt.receiptNumber}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {formatDate(rcpt.date)}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {rcpt.clientName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-800">
                      <div className="font-semibold">{rcpt.phase || 'Phase II'}</div>
                      <div className="text-[11px] text-slate-500">{rcpt.unitNumber || '-'}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] border border-slate-200 font-medium">
                        {rcpt.paymentFor}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {rcpt.paymentMode}
                    </td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-emerald-700 text-sm font-mono">
                      {formatPKR(rcpt.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => onViewReceipt(rcpt)}
                        className="inline-flex items-center space-x-1 bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white px-2.5 py-1 rounded-lg text-xs font-bold transition border border-blue-200"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Slip</span>
                      </button>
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
