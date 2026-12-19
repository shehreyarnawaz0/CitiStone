import React, { useState, useMemo } from 'react';
import {
  Users,
  Search,
  Plus,
  Eye,
  Edit2,
  Trash2,
  Phone,
  Receipt,
  Mail,
  MapPin,
  X
} from 'lucide-react';
import { formatPKR, formatDate } from '../utils/formatters';

export default function ClientsView({
  data,
  onSaveData,
  onOpenClientModal,
  onEditClient,
  onNavigateToNewReceipt,
  onViewReceipt,
  onNotify
}) {
  const clients = data?.clients || [];
  const plotInventory = data?.plotInventory || [];
  const receipts = data?.receipts || [];

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClientDetail, setSelectedClientDetail] = useState(null);

  const filteredClients = useMemo(() => {
    if (!searchTerm) return clients;
    const s = searchTerm.toLowerCase();
    return clients.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(s) ||
        (c.phone || '').includes(s) ||
        (c.cnic || '').includes(s) ||
        (c.city || '').toLowerCase().includes(s)
    );
  }, [clients, searchTerm]);

  const getClientStats = (client) => {
    const clientPlots = plotInventory.filter(
      (p) => (p.customerPhone && p.customerPhone === client.phone) ||
             (p.customerName && p.customerName.toLowerCase() === client.name.toLowerCase())
    );
    const clientReceipts = receipts.filter(
      (r) => (r.clientPhone && r.clientPhone === client.phone) ||
             (r.clientName && r.clientName.toLowerCase() === client.name.toLowerCase()) ||
             r.clientId === client.id
    );

    const totalBookedValue = clientPlots.reduce((sum, p) => sum + (Number(p.totalPrice) || 0), 0);
    const totalPaid = clientReceipts.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
    const balance = Math.max(0, totalBookedValue - totalPaid);

    return {
      plotCount: clientPlots.length,
      receiptCount: clientReceipts.length,
      totalBookedValue,
      totalPaid,
      balance,
      clientPlots,
      clientReceipts,
    };
  };

  const handleDeleteClient = async (clientId, clientName) => {
    if (!window.confirm(`Delete client "${clientName}"?`)) return;
    const updated = clients.filter((c) => c.id !== clientId);
    const updatedDeletedIds = Array.from(new Set([...(data?.deletedClientIds || []), clientId]));
    await onSaveData({
      ...data,
      clients: updated,
      deletedClientIds: updatedDeletedIds,
      updatedAt: new Date().toISOString(),
    });
    onNotify?.({
      type: 'info',
      message: `Client ${clientName} removed.`,
    });
    if (selectedClientDetail?.id === clientId) {
      setSelectedClientDetail(null);
    }
  };

  return (
    <div className="space-y-6 text-slate-900">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center space-x-2">
            <Users className="w-5 h-5 text-blue-600" />
            <span>Clients Directory</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your buyers, investors, and clients. Track ledgers, contact details, and payment histories.
          </p>
        </div>

        <button
          onClick={onOpenClientModal}
          className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md transition"
        >
          <Plus className="w-4 h-4" />
          <span>Register New Client</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-xs">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by client name, mobile #, CNIC or city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white"
          />
        </div>
        <div className="text-xs text-slate-500 font-medium">
          Showing <strong className="text-slate-900">{filteredClients.length}</strong> clients
        </div>
      </div>

      {/* Clients Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredClients.map((client) => {
          const stats = getClientStats(client);

          return (
            <div
              key={client.id}
              className="bg-white border border-slate-200 hover:border-blue-300 rounded-2xl p-5 space-y-4 transition flex flex-col justify-between shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-base">
                      {client.name}
                    </h3>
                    <div className="text-xs text-slate-500 mt-0.5">
                      S/O: {client.fatherName || 'N/A'}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded font-bold">
                    {client.id}
                  </span>
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-slate-700">
                  <div className="flex items-center space-x-2">
                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="font-bold">{client.phone}</span>
                  </div>
                  <div className="text-slate-500 font-mono text-[11px]">
                    CNIC: {client.cnic || 'No CNIC'}
                  </div>
                  {client.address && (
                    <div className="text-[11px] text-slate-500 line-clamp-1">
                      📍 {client.address}
                    </div>
                  )}
                </div>

                <div className="mt-4 bg-slate-50 p-3 rounded-xl border border-slate-200 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-500 font-bold uppercase">Total Paid</div>
                    <div className="font-extrabold text-emerald-700 font-mono mt-0.5">
                      {formatPKR(stats.totalPaid)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 font-bold uppercase">Pending Dues</div>
                    <div className="font-extrabold text-amber-600 font-mono mt-0.5">
                      {formatPKR(stats.balance)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={() => setSelectedClientDetail(client)}
                  className="text-xs text-blue-700 hover:text-blue-900 font-bold flex items-center space-x-1"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View Details & History</span>
                </button>

                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => onEditClient(client)}
                    title="Edit Client"
                    className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => handleDeleteClient(client.id, client.name)}
                    title="Delete"
                    className="p-1.5 bg-red-50 hover:bg-red-600 text-red-600 hover:text-white rounded-lg transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Client Detail Ledger Modal */}
      {selectedClientDetail && (() => {
        const stats = getClientStats(selectedClientDetail);

        return (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-900">
              <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
                    <span>{selectedClientDetail.name}</span>
                    <span className="text-xs font-mono text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                      {selectedClientDetail.id}
                    </span>
                  </h3>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Client Details & Payment History
                  </div>
                </div>

                <button
                  onClick={() => setSelectedClientDetail(null)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-5">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-bold">Father / Husband</span>
                    <strong className="text-slate-900">{selectedClientDetail.fatherName || '-'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-bold">CNIC No</span>
                    <strong className="text-slate-900 font-mono">{selectedClientDetail.cnic || '-'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-bold">Mobile Phone</span>
                    <strong className="text-slate-900">{selectedClientDetail.phone}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-bold">Email</span>
                    <strong className="text-slate-900">{selectedClientDetail.email || '-'}</strong>
                  </div>
                </div>

                {/* Financial Summary */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
                    <div className="text-[10px] text-slate-500 uppercase font-bold">Total Plots Value</div>
                    <div className="text-base font-extrabold text-slate-900 mt-1">
                      {formatPKR(stats.totalBookedValue)}
                    </div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
                    <div className="text-[10px] text-slate-500 uppercase font-bold">Total Paid to Date</div>
                    <div className="text-base font-extrabold text-emerald-700 mt-1">
                      {formatPKR(stats.totalPaid)}
                    </div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
                    <div className="text-[10px] text-slate-500 uppercase font-bold">Outstanding Due</div>
                    <div className="text-base font-extrabold text-amber-600 mt-1">
                      {formatPKR(stats.balance)}
                    </div>
                  </div>
                </div>

                {/* Associated Plots in Inventory */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                    Plots in Inventory ({stats.clientPlots.length})
                  </h4>
                  {stats.clientPlots.length === 0 ? (
                    <div className="text-xs text-slate-500 bg-slate-50 p-4 rounded-xl text-center border border-slate-200">
                      No plots associated directly with this customer.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {stats.clientPlots.map((plot) => (
                        <div
                          key={plot.id}
                          className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                        >
                          <div>
                            <div className="font-extrabold text-blue-700 text-sm">{plot.plotNumber}</div>
                            <div className="text-slate-600 text-[11px]">{plot.phase} • {plot.size}</div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-slate-900">{formatPKR(plot.totalPrice)}</div>
                            <div className="text-[10px] text-emerald-700 font-semibold">Paid: {formatPKR(plot.paidAmount)}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Payment Slips History */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                    Payment Receipts ({stats.clientReceipts.length})
                  </h4>
                  {stats.clientReceipts.length === 0 ? (
                    <div className="text-xs text-slate-500 bg-slate-50 p-4 rounded-xl text-center border border-slate-200">
                      No receipts issued yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs text-slate-700">
                        <thead className="bg-slate-100 text-slate-600 text-[10px] uppercase font-bold border-b border-slate-200">
                          <tr>
                            <th className="py-2.5 px-3">Receipt #</th>
                            <th className="py-2.5 px-3">Date</th>
                            <th className="py-2.5 px-3">Purpose</th>
                            <th className="py-2.5 px-3">Phase & Plot</th>
                            <th className="py-2.5 px-3 text-right">Amount (PKR)</th>
                            <th className="py-2.5 px-3 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {stats.clientReceipts.map((rcpt) => (
                            <tr key={rcpt.id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-3 font-mono font-bold text-blue-700">{rcpt.receiptNumber}</td>
                              <td className="py-2.5 px-3 text-slate-500">{formatDate(rcpt.date)}</td>
                              <td className="py-2.5 px-3">{rcpt.paymentFor}</td>
                              <td className="py-2.5 px-3 font-semibold">{rcpt.phase} - {rcpt.unitNumber}</td>
                              <td className="py-2.5 px-3 text-right font-extrabold text-emerald-700">{formatPKR(rcpt.amount)}</td>
                              <td className="py-2.5 px-3 text-center">
                                <button
                                  onClick={() => onViewReceipt(rcpt)}
                                  className="text-blue-700 hover:underline font-bold text-xs"
                                >
                                  View Slip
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
            </div>
          </div>
        );
      })()}
    </div>
  );
}
