import React, { useState, useMemo } from 'react';
import {
  Home,
  Search,
  Plus,
  Receipt,
  Edit2,
  Trash2,
  Building,
  CheckCircle2,
  Clock,
  ArrowUpRight
} from 'lucide-react';
import { formatPKR, formatDate } from '../utils/formatters';

export default function BookingsView({
  data,
  onSaveData,
  onOpenBookingModal,
  onEditBooking,
  onNavigateToNewReceipt,
  onNotify
}) {
  const bookings = data?.bookings || [];
  const clients = data?.clients || [];
  const projects = data?.projects || [];
  const receipts = data?.receipts || [];

  const [searchTerm, setSearchTerm] = useState('');
  const [filterProject, setFilterProject] = useState('ALL');

  // Calculate payment stats for each booking
  const enrichedBookings = useMemo(() => {
    return bookings.map((b) => {
      const client = clients.find((c) => c.id === b.clientId);
      const project = projects.find((p) => p.id === b.projectId);
      const bookingReceipts = receipts.filter((r) => r.bookingId === b.id);
      const totalPaid = bookingReceipts.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
      const totalPrice = Number(b.totalPrice) || 0;
      const remainingBalance = Math.max(0, totalPrice - totalPaid);
      const progressPercent = totalPrice > 0 ? Math.min(100, Math.round((totalPaid / totalPrice) * 100)) : 0;

      return {
        ...b,
        clientName: b.clientName || client?.name || 'Walk-in Client',
        clientPhone: b.clientPhone || client?.phone || '',
        projectName: b.projectName || project?.name || 'Citi Stone Project',
        totalPaid,
        remainingBalance,
        progressPercent,
      };
    });
  }, [bookings, clients, projects, receipts]);

  const filteredBookings = useMemo(() => {
    return enrichedBookings.filter((b) => {
      const s = searchTerm.toLowerCase();
      const matchesSearch =
        !searchTerm ||
        b.unitNumber.toLowerCase().includes(s) ||
        b.clientName.toLowerCase().includes(s) ||
        b.projectName.toLowerCase().includes(s);

      const matchesProject = filterProject === 'ALL' || b.projectId === filterProject;

      return matchesSearch && matchesProject;
    });
  }, [enrichedBookings, searchTerm, filterProject]);

  const totalBookedValue = useMemo(() => {
    return filteredBookings.reduce((sum, b) => sum + Number(b.totalPrice || 0), 0);
  }, [filteredBookings]);

  const totalReceived = useMemo(() => {
    return filteredBookings.reduce((sum, b) => sum + Number(b.totalPaid || 0), 0);
  }, [filteredBookings]);

  const totalRemaining = Math.max(0, totalBookedValue - totalReceived);

  const handleDeleteBooking = async (bookingId, unitNumber) => {
    if (!window.confirm(`Are you sure you want to delete booking for "${unitNumber}"?`)) return;
    const updatedBookings = bookings.filter((b) => b.id !== bookingId);
    await onSaveData({ ...data, bookings: updatedBookings });
    onNotify?.({
      type: 'info',
      message: `Booking ${unitNumber} removed.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 p-5 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center space-x-2">
            <Home className="w-5 h-5 text-blue-400" />
            <span>Plot & Property Bookings</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Registry of all plots, villas, apartments, and commercial units booked by clients.
          </p>
        </div>

        <button
          onClick={onOpenBookingModal}
          className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-lg shadow-blue-600/30 transition transform hover:-translate-y-0.5"
        >
          <Plus className="w-4 h-4" />
          <span>New Plot / Unit Booking</span>
        </button>
      </div>

      {/* KPI Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Booked Inventory</div>
          <div className="text-lg font-extrabold text-white mt-1">{formatPKR(totalBookedValue)}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{filteredBookings.length} total units</div>
        </div>

        <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Recovered Amount</div>
          <div className="text-lg font-extrabold text-emerald-400 mt-1">{formatPKR(totalReceived)}</div>
          <div className="text-[11px] text-emerald-500/80 mt-0.5">
            {totalBookedValue > 0 ? Math.round((totalReceived / totalBookedValue) * 100) : 0}% recovery rate
          </div>
        </div>

        <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Outstanding Installment Balance</div>
          <div className="text-lg font-extrabold text-amber-400 mt-1">{formatPKR(totalRemaining)}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Future receivables</div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by plot #, client name, project..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#080d1a] border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center space-x-2 w-full md:w-auto">
          <select
            value={filterProject}
            onChange={(e) => setFilterProject(e.target.value)}
            className="bg-[#080d1a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bookings Table / Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredBookings.map((b) => (
          <div
            key={b.id}
            className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-xl p-5 space-y-3.5 transition flex flex-col justify-between shadow-sm"
          >
            <div>
              {/* Unit & Project Header */}
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-extrabold text-white text-base">
                    {b.unitNumber}
                  </h3>
                  <div className="text-xs text-blue-400 font-medium">
                    {b.projectName}
                  </div>
                </div>
                <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-medium border border-slate-700">
                  {b.unitType}
                </span>
              </div>

              {/* Client & Size */}
              <div className="mt-3 text-xs space-y-1 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
                <div className="flex justify-between">
                  <span className="text-slate-400">Allottee:</span>
                  <span className="font-bold text-white">{b.clientName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Size / Area:</span>
                  <span className="text-slate-200">{b.size || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Booking Date:</span>
                  <span className="text-slate-400">{formatDate(b.bookingDate)}</span>
                </div>
              </div>

              {/* Financial Progress */}
              <div className="mt-3 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Paid: <strong className="text-emerald-400">{formatPKR(b.totalPaid)}</strong></span>
                  <span className="text-slate-400">Total: <strong className="text-white">{formatPKR(b.totalPrice)}</strong></span>
                </div>

                <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-blue-600 to-emerald-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${b.progressPercent}%` }}
                  />
                </div>

                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Progress: {b.progressPercent}%</span>
                  <span>Bal: <strong className="text-red-400">{formatPKR(b.remainingBalance)}</strong></span>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
              <button
                onClick={() => onNavigateToNewReceipt(b.clientId, b.id)}
                className="flex items-center space-x-1.5 text-xs font-semibold bg-blue-600/20 hover:bg-blue-600 text-blue-400 hover:text-white px-3 py-1.5 rounded-lg transition border border-blue-500/30"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>+ Payment Slip</span>
              </button>

              <div className="flex items-center space-x-1">
                <button
                  onClick={() => onEditBooking(b)}
                  title="Edit Booking"
                  className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg transition border border-slate-700"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={() => handleDeleteBooking(b.id, b.unitNumber)}
                  title="Delete Booking"
                  className="p-1.5 bg-red-500/10 hover:bg-red-600 text-red-400 hover:text-white rounded-lg transition border border-red-500/20"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

          </div>
        ))}
      </div>
    </div>
  );
}

