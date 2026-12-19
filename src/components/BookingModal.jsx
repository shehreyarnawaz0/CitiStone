import React, { useState } from 'react';
import { X, Home, Check } from 'lucide-react';
import { formatPKR } from '../utils/formatters';

export default function BookingModal({ booking, clients, projects, onClose, onSave }) {
  const isEditing = !!booking;

  const [clientName, setClientName] = useState(booking?.clientName || '');
  const [clientId, setClientId] = useState(booking?.clientId || '');
  const [projectName, setProjectName] = useState(booking?.projectName || (projects[0]?.name || 'Citi Stone Heights'));
  const [unitNumber, setUnitNumber] = useState(booking?.unitNumber || '');
  const [unitType, setUnitType] = useState(booking?.unitType || '5 Marla Residential Plot');
  const [size, setSize] = useState(booking?.size || '5 Marla');
  const [totalPrice, setTotalPrice] = useState(booking?.totalPrice ? String(booking.totalPrice) : '');
  const [downPayment, setDownPayment] = useState(booking?.downPayment ? String(booking.downPayment) : '');
  const [totalInstallments, setTotalInstallments] = useState(booking?.totalInstallments ? String(booking.totalInstallments) : '24');
  const [bookingDate, setBookingDate] = useState(booking?.bookingDate || new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState(booking?.notes || '');

  // Prepopulate if client selected
  const handleSelectClient = (e) => {
    const id = e.target.value;
    setClientId(id);
    const found = clients.find((c) => c.id === id);
    if (found) setClientName(found.name);
  };

  const numericTotal = Number(totalPrice) || 0;
  const numericDown = Number(downPayment) || 0;
  const numericInst = Number(totalInstallments) || 1;
  const balanceToInstallment = Math.max(0, numericTotal - numericDown);
  const calculatedMonthly = Math.round(balanceToInstallment / (numericInst > 0 ? numericInst : 1));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!clientName.trim()) {
      alert('Please enter or select a Client Name.');
      return;
    }
    if (!unitNumber.trim()) {
      alert('Please enter a Plot / Unit number.');
      return;
    }
    if (!numericTotal || numericTotal <= 0) {
      alert('Please enter a valid total price.');
      return;
    }

    const payload = {
      id: booking?.id || `BK-${Date.now().toString().slice(-4)}`,
      clientId: clientId || null,
      clientName: clientName.trim(),
      projectName: projectName.trim(),
      unitNumber: unitNumber.trim(),
      unitType,
      size: size.trim(),
      totalPrice: numericTotal,
      downPayment: numericDown,
      totalInstallments: numericInst,
      monthlyInstallment: calculatedMonthly,
      bookingDate,
      status: booking?.status || 'Active',
      notes: notes.trim(),
    };

    onSave(payload);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#080d1a] px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center space-x-2">
            <Home className="w-5 h-5 text-blue-400" />
            <span>{isEditing ? 'Edit Plot / Property Booking' : 'New Plot / Unit Booking'}</span>
          </h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Row 1: Client Name & Dropdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Client Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Type client full name..."
                value={clientName}
                onChange={(e) => {
                  setClientName(e.target.value);
                  setClientId('');
                }}
                className="w-full bg-[#080d1a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500 font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Or Select Registered Client
              </label>
              <select
                value={clientId}
                onChange={handleSelectClient}
                className="w-full bg-[#080d1a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              >
                <option value="">-- Choose if registered --</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.phone ? `(${c.phone})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Project & Unit # */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Project Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Citi Stone Heights"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="w-full bg-[#080d1a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Plot / Unit Number <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Plot # 45, Street 4"
                value={unitNumber}
                onChange={(e) => setUnitNumber(e.target.value)}
                className="w-full bg-[#080d1a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-semibold focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Row 3: Size & Unit Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Unit Type & Category
              </label>
              <input
                type="text"
                placeholder="e.g. Residential Plot, Commercial Shop, Villa"
                value={unitType}
                onChange={(e) => setUnitType(e.target.value)}
                className="w-full bg-[#080d1a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Size / Area
              </label>
              <input
                type="text"
                placeholder="e.g. 5 Marla, 10 Marla, 1 Kanal"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                className="w-full bg-[#080d1a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Row 4: Pricing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Total Agreed Price (PKR) <span className="text-red-400">*</span>
              </label>
              <input
                type="number"
                required
                placeholder="e.g. 4500000"
                value={totalPrice}
                onChange={(e) => setTotalPrice(e.target.value)}
                className="w-full bg-[#080d1a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-emerald-400 font-bold focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Down Payment / Advance (PKR)
              </label>
              <input
                type="number"
                placeholder="e.g. 900000"
                value={downPayment}
                onChange={(e) => setDownPayment(e.target.value)}
                className="w-full bg-[#080d1a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Row 5: Installments & Booking Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Total Installments (Months)
              </label>
              <input
                type="number"
                value={totalInstallments}
                onChange={(e) => setTotalInstallments(e.target.value)}
                className="w-full bg-[#080d1a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              />
              <div className="text-[11px] text-blue-400 mt-1">
                Est. Monthly: {formatPKR(calculatedMonthly)}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Booking Date
              </label>
              <input
                type="date"
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full bg-[#080d1a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Plot Location / Remarks
            </label>
            <input
              type="text"
              placeholder="e.g. Park facing, Corner plot, 50ft road"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-[#080d1a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Buttons */}
          <div className="pt-4 border-t border-slate-800 flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center space-x-1.5 px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-lg shadow-blue-600/30 transition"
            >
              <Check className="w-4 h-4" />
              <span>{isEditing ? 'Save Changes' : 'Confirm Booking'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
