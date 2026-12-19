import React, { useState } from 'react';
import { X, Building, Check } from 'lucide-react';

export default function ProjectModal({ project, onClose, onSave }) {
  const isEditing = !!project;

  const [name, setName] = useState(project?.name || '');
  const [type, setType] = useState(project?.type || 'Commercial & Residential Complex');
  const [location, setLocation] = useState(project?.location || '');
  const [totalUnits, setTotalUnits] = useState(project?.totalUnits ? String(project.totalUnits) : '50');
  const [status, setStatus] = useState(project?.status || 'Active');
  const [notes, setNotes] = useState(project?.notes || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Please enter project name');
      return;
    }

    const payload = {
      id: project?.id || `PRJ-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      type: type.trim(),
      location: location.trim(),
      totalUnits: Number(totalUnits) || 0,
      status,
      notes: notes.trim(),
    };

    onSave(payload);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#080d1a] px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center space-x-2">
            <Building className="w-5 h-5 text-blue-400" />
            <span>{isEditing ? 'Edit Project' : 'Add New Project'}</span>
          </h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Project Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Citi Stone Heights"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#080d1a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Project Type
              </label>
              <input
                type="text"
                placeholder="e.g. Residential Scheme, Commercial Plaza"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full bg-[#080d1a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Total Units / Plots
              </label>
              <input
                type="number"
                placeholder="50"
                value={totalUnits}
                onChange={(e) => setTotalUnits(e.target.value)}
                className="w-full bg-[#080d1a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Location / Address
              </label>
              <input
                type="text"
                placeholder="e.g. Main Boulevard, DHA Phase 6"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full bg-[#080d1a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full bg-[#080d1a] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              >
                <option value="Active">Active</option>
                <option value="Under Construction">Under Construction</option>
                <option value="Booking Open">Booking Open</option>
                <option value="Upcoming">Upcoming</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Project Overview / Remarks
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Ground + 8 luxury apartments, modern elevators, dedicated parking."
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
              <span>{isEditing ? 'Save Changes' : 'Create Project'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

