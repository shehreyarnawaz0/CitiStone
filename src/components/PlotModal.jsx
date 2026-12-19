import React, { useState } from 'react';
import { X, Layers, Check } from 'lucide-react';
import { formatCNIC, formatPhone } from '../utils/formatters';
import {
  CITI_STONE_PHASES,
  RESIDENTIAL_BLOCKS,
  RESIDENTIAL_SIZES,
  COMMERCIAL_BLOCKS,
  COMMERCIAL_SIZES
} from '../utils/constants';

export default function PlotModal({ plot, onClose, onSave }) {
  const isEditing = !!plot;

  const initialPhase = plot?.phase || 'Etihad Town Phase I';
  const isInitialInList = CITI_STONE_PHASES.includes(initialPhase);
  const isInitialCommercial = (plot?.category || '').toLowerCase().includes('commercial');

  const [plotNumber, setPlotNumber] = useState(plot?.plotNumber || '');
  const [selectedPhaseOption, setSelectedPhaseOption] = useState(isInitialInList ? initialPhase : 'Other');
  const [phase, setPhase] = useState(initialPhase);

  const [plotCategoryType, setPlotCategoryType] = useState(isInitialCommercial ? 'Commercial' : 'Residential');
  const [category, setCategory] = useState(plot?.category || (isInitialCommercial ? 'Commercial Plot' : 'Residential Plot'));
  
  const [selectedBlockOption, setSelectedBlockOption] = useState(
    isInitialCommercial
      ? (COMMERCIAL_BLOCKS.includes(plot?.block) ? plot?.block : (plot?.block ? 'Other' : 'Pine Vertical Avenue'))
      : (RESIDENTIAL_BLOCKS.includes(plot?.block) ? plot?.block : (plot?.block ? 'Other' : 'Block A'))
  );
  const [block, setBlock] = useState(plot?.block || (isInitialCommercial ? 'Pine Vertical Avenue' : 'Block A'));
  
  const [selectedSizeOption, setSelectedSizeOption] = useState(
    isInitialCommercial
      ? (COMMERCIAL_SIZES.includes(plot?.size) ? plot?.size : (plot?.size ? 'Other' : '4 Marla'))
      : (RESIDENTIAL_SIZES.includes(plot?.size) ? plot?.size : (plot?.size ? 'Other' : '5 Marla'))
  );
  const [size, setSize] = useState(plot?.size || (isInitialCommercial ? '4 Marla' : '5 Marla'));

  const handleCategoryChange = (newCat) => {
    setPlotCategoryType(newCat);
    setCategory(`${newCat} Plot`);
    if (newCat === 'Commercial') {
      setSelectedBlockOption('Pine Vertical Avenue');
      setBlock('Pine Vertical Avenue');
      setSelectedSizeOption('4 Marla');
      setSize('4 Marla');
    } else {
      setSelectedBlockOption('Block A');
      setBlock('Block A');
      setSelectedSizeOption('5 Marla');
      setSize('5 Marla');
    }
  };
  
  const [customerName, setCustomerName] = useState(plot?.customerName || '');
  const [customerPhone, setCustomerPhone] = useState(plot?.customerPhone || '');
  const [customerCnic, setCustomerCnic] = useState(plot?.customerCnic || '');
  const [customerEmail, setCustomerEmail] = useState(plot?.customerEmail || '');

  const [totalPrice, setTotalPrice] = useState(plot?.totalPrice ? String(plot.totalPrice) : '');
  const [bookingAmount, setBookingAmount] = useState(plot?.bookingAmount ? String(plot.bookingAmount) : '');
  const [downPayment, setDownPayment] = useState(plot?.downPayment ? String(plot.downPayment) : '');
  const [installmentPaid, setInstallmentPaid] = useState(
    plot?.installmentPaid !== undefined && plot?.installmentPaid !== null
      ? String(plot.installmentPaid)
      : (plot?.downPayment ? String(Math.max(0, (plot?.paidAmount || 0) - plot.downPayment)) : (plot?.paidAmount ? String(plot.paidAmount) : ''))
  );
  const [otherCharges, setOtherCharges] = useState(plot?.otherCharges ? String(plot.otherCharges) : '');
  const [status, setStatus] = useState(plot?.status || 'Booked');
  const [notes, setNotes] = useState(plot?.notes || '');

  const numTotal = Number(totalPrice) || 0;
  const numBooking = Number(bookingAmount) || 0;
  const numDown = Number(downPayment) || 0;
  const numInstallment = Number(installmentPaid) || 0;
  const numOther = Number(otherCharges) || 0;
  const numPaid = numBooking + numDown + numInstallment + numOther;
  const remaining = Math.max(0, numTotal - numPaid);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!plotNumber.trim()) {
      alert('Please enter Plot Number.');
      return;
    }

    const payload = {
      id: plot?.id || `PLOT-${Date.now().toString().slice(-4)}`,
      plotNumber: plotNumber.trim(),
      phase: phase.trim(),
      block: block.trim(),
      size: size.trim(),
      category,
      customerName: customerName.trim(),
      customerPhone: formatPhone(customerPhone),
      customerCnic: formatCNIC(customerCnic),
      customerEmail: customerEmail.trim(),
      totalPrice: numTotal,
      bookingAmount: numBooking,
      downPayment: numDown,
      installmentPaid: numInstallment,
      otherCharges: numOther,
      paidAmount: numPaid,
      remainingBalance: remaining,
      status,
      notes: notes.trim(),
      createdAt: plot?.createdAt || new Date().toISOString(),
    };

    onSave(payload);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden text-slate-900">
        {/* Header */}
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
            <Layers className="w-5 h-5 text-blue-600" />
            <span>{isEditing ? 'Edit Plot in Inventory' : 'Add Plot to Inventory'}</span>
          </h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          
          {/* Section 1: Plot Location & Size */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-slate-200">
              <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">
                1. Plot & Phase Details
              </span>
              <div className="flex items-center space-x-1.5">
                <button
                  type="button"
                  onClick={() => handleCategoryChange('Residential')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    plotCategoryType === 'Residential'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  🏡 Residential
                </button>
                <button
                  type="button"
                  onClick={() => handleCategoryChange('Commercial')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    plotCategoryType === 'Commercial'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  🏢 Commercial
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Plot # <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Plot # 45 / Shop # 12"
                  value={plotNumber}
                  onChange={(e) => setPlotNumber(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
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
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-blue-800 focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  {CITI_STONE_PHASES.map((ph) => (
                    <option key={ph} value={ph}>
                      {ph}
                    </option>
                  ))}
                  <option value="Other">Other (Custom Phase)</option>
                </select>

                {selectedPhaseOption === 'Other' && (
                  <input
                    type="text"
                    required
                    placeholder="Type phase name..."
                    value={phase}
                    onChange={(e) => setPhase(e.target.value)}
                    className="mt-2 w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-blue-700 focus:outline-none focus:border-blue-500"
                  />
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {plotCategoryType === 'Commercial' ? 'Commercial Block' : 'Block'} <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedBlockOption}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedBlockOption(val);
                    if (val !== 'Other') {
                      setBlock(val);
                    } else {
                      setBlock('');
                    }
                  }}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  {(plotCategoryType === 'Commercial' ? COMMERCIAL_BLOCKS : RESIDENTIAL_BLOCKS).map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                  <option value="Other">Other (Custom Block)</option>
                </select>

                {selectedBlockOption === 'Other' && (
                  <input
                    type="text"
                    placeholder="Type custom block..."
                    value={block}
                    onChange={(e) => setBlock(e.target.value)}
                    className="mt-2 w-full bg-white border border-blue-300 rounded-lg px-3 py-1.5 text-xs font-bold text-blue-900 focus:outline-none focus:border-blue-500"
                  />
                )}
              </div>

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
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  {(plotCategoryType === 'Commercial' ? COMMERCIAL_SIZES : RESIDENTIAL_SIZES).map((s) => (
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

          {/* Section 2: Customer Particulars */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3">
            <div className="text-xs font-bold text-blue-700 uppercase tracking-wider">
              2. Allottee / Customer Details
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Muhammad Asif"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Customer Mobile Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. 0300-1234567"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  CNIC Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. 35201-1234567-1"
                  value={customerCnic}
                  onChange={(e) => setCustomerCnic(formatCNIC(e.target.value))}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email / Gmail
                </label>
                <input
                  type="email"
                  placeholder="customer@gmail.com"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Financial Pricing */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3">
            <div className="text-xs font-bold text-blue-700 uppercase tracking-wider">
              3. Pricing & Payments Breakdown (PKR)
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Total Plot Price
                </label>
                <input
                  type="number"
                  placeholder="e.g. 4500000"
                  value={totalPrice}
                  onChange={(e) => setTotalPrice(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Booking Amount
                </label>
                <input
                  type="number"
                  placeholder="e.g. 200000"
                  value={bookingAmount}
                  onChange={(e) => setBookingAmount(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-amber-700 focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Down Payment
                </label>
                <input
                  type="number"
                  placeholder="e.g. 500000"
                  value={downPayment}
                  onChange={(e) => setDownPayment(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-blue-700 focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Installments Paid
                </label>
                <input
                  type="number"
                  placeholder="e.g. 500000"
                  value={installmentPaid}
                  onChange={(e) => setInstallmentPaid(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-teal-700 focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Other / Possession
                </label>
                <input
                  type="number"
                  placeholder="e.g. 50000"
                  value={otherCharges}
                  onChange={(e) => setOtherCharges(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-purple-700 focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>
            </div>

            {/* Quick Financial Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white p-2.5 rounded-lg border border-slate-200">
              <div className="flex items-center justify-between px-2">
                <span className="text-xs text-slate-600 font-medium">Total Paid:</span>
                <span className="text-xs font-extrabold text-emerald-700 font-mono">
                  PKR {numPaid.toLocaleString('en-PK')}
                </span>
              </div>
              <div className="flex items-center justify-between px-2 sm:border-l sm:border-slate-200">
                <span className="text-xs text-slate-600 font-medium">Remaining Balance:</span>
                <span className="text-xs font-extrabold text-red-600 font-mono">
                  PKR {remaining.toLocaleString('en-PK')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Inventory Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                >
                  <option value="Booked">Booked</option>
                  <option value="Available">Available</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Transferred">Transferred</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Location Features / Remarks
                </label>
                <input
                  type="text"
                  placeholder="e.g. Park facing, Corner, 50ft road"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Buttons */}
          <div className="pt-3 border-t border-slate-200 flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center space-x-1.5 px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition"
            >
              <Check className="w-4 h-4" />
              <span>{isEditing ? 'Save Changes' : 'Add to Inventory'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

