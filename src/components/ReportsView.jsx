import React from 'react';
import { BarChart3, TrendingUp, Layers, CheckCircle, Printer } from 'lucide-react';
import { formatPKR } from '../utils/formatters';

export default function ReportsView({ data }) {
  const receipts = data?.receipts || [];
  const plotInventory = data?.plotInventory || [];

  const totalInflow = receipts.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const totalPlotValue = plotInventory.reduce((sum, p) => sum + Number(p.totalPrice || 0), 0);
  const totalPlotPaid = plotInventory.reduce((sum, p) => sum + Number(p.paidAmount || 0), 0);
  const totalOutstanding = Math.max(0, totalPlotValue - totalPlotPaid);

  // Phase breakdown
  const phaseMap = {};
  plotInventory.forEach((p) => {
    const ph = p.phase || 'Other Phase';
    if (!phaseMap[ph]) {
      phaseMap[ph] = { count: 0, total: 0, paid: 0 };
    }
    phaseMap[ph].count += 1;
    phaseMap[ph].total += Number(p.totalPrice || 0);
    phaseMap[ph].paid += Number(p.paidAmount || 0);
  });
  const phaseBreakdown = Object.entries(phaseMap);

  // Payment Mode Breakdown
  const paymentModeMap = {};
  receipts.forEach((r) => {
    const mode = r.paymentMode || 'Cash';
    paymentModeMap[mode] = (paymentModeMap[mode] || 0) + Number(r.amount || 0);
  });
  const paymentModes = Object.entries(paymentModeMap).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6 text-slate-900">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            <span>Financial Recovery & Plot Ledger</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Phase-wise plot recovery ledgers, payment mode breakdown, and total cash inflow.
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-4 py-2.5 rounded-xl border border-slate-300 transition"
        >
          <Printer className="w-4 h-4 text-blue-600" />
          <span>Print Statement</span>
        </button>
      </div>

      {/* Recovery Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Total Collections</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-2 font-mono">
            {formatPKR(totalInflow)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">From {receipts.length} payment slips</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Total Inventory Value</span>
            <Layers className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2 font-mono">
            {formatPKR(totalPlotValue)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">{plotInventory.length} plots recorded</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Outstanding Balance</span>
            <CheckCircle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-amber-600 mt-2 font-mono">
            {formatPKR(totalOutstanding)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Pending client recovery</div>
        </div>
      </div>

      {/* Phase-wise Recovery Breakdown */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
          Phase-Wise Plot Recovery Ledger
        </h3>

        {phaseBreakdown.length === 0 ? (
          <div className="text-xs text-slate-500 py-4 text-center">
            No plots added to inventory yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-600 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Phase Name</th>
                  <th className="py-3 px-4 text-center">Total Plots</th>
                  <th className="py-3 px-4 text-right">Total Value (PKR)</th>
                  <th className="py-3 px-4 text-right">Recovered (PKR)</th>
                  <th className="py-3 px-4 text-right">Outstanding (PKR)</th>
                  <th className="py-3 px-4 text-center">Recovery %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {phaseBreakdown.map(([phaseName, info]) => {
                  const rem = Math.max(0, info.total - info.paid);
                  const pct = info.total > 0 ? Math.round((info.paid / info.total) * 100) : 0;
                  return (
                    <tr key={phaseName} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-bold text-blue-800">{phaseName}</td>
                      <td className="py-3 px-4 text-center font-semibold">{info.count}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">{formatPKR(info.total)}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">{formatPKR(info.paid)}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-amber-600">{formatPKR(rem)}</td>
                      <td className="py-3 px-4 text-center">
                        <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded font-bold text-[11px]">
                          {pct}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment Modes Breakdown */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
          Collections by Payment Mode
        </h3>

        {paymentModes.length === 0 ? (
          <div className="text-xs text-slate-500 py-4 text-center">No receipts recorded yet.</div>
        ) : (
          <div className="space-y-3">
            {paymentModes.map(([mode, amount]) => {
              const pct = totalInflow > 0 ? Math.round((amount / totalInflow) * 100) : 0;
              return (
                <div key={mode} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-800">{mode}</span>
                    <span className="font-mono text-emerald-700 font-bold">{formatPKR(amount)} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div 
                      className="bg-emerald-600 h-full rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
