import React, { useState } from 'react';
import { Building, Plus, Edit2, Trash2, Home, MapPin } from 'lucide-react';
import { formatPKR } from '../utils/formatters';

export default function ProjectsView({
  data,
  onSaveData,
  onOpenProjectModal,
  onEditProject,
  onNotify
}) {
  const projects = data?.projects || [];
  const bookings = data?.bookings || [];

  const handleDeleteProject = async (projectId, projectName) => {
    if (!window.confirm(`Are you sure you want to delete project "${projectName}"?`)) return;
    const updatedProjects = projects.filter((p) => p.id !== projectId);
    await onSaveData({ ...data, projects: updatedProjects });
    onNotify?.({
      type: 'info',
      message: `Project ${projectName} deleted.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 p-5 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center space-x-2">
            <Building className="w-5 h-5 text-blue-400" />
            <span>Projects & Construction Sites</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage your real estate developments, housing schemes, high-rise buildings, and commercial plazas.
          </p>
        </div>

        <button
          onClick={onOpenProjectModal}
          className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-lg shadow-blue-600/30 transition transform hover:-translate-y-0.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Project</span>
        </button>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {projects.map((p) => {
          const projectBookings = bookings.filter((b) => b.projectId === p.id);
          const bookedCount = projectBookings.length;
          const availableCount = Math.max(0, (p.totalUnits || 0) - bookedCount);
          const totalBookedValue = projectBookings.reduce((sum, b) => sum + Number(b.totalPrice || 0), 0);

          return (
            <div
              key={p.id}
              className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-xl p-5 space-y-4 transition flex flex-col justify-between shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-extrabold text-white text-base">
                      {p.name}
                    </h3>
                    <div className="text-xs text-blue-400 mt-0.5">{p.type}</div>
                  </div>
                  <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-semibold border border-slate-700">
                    {p.status}
                  </span>
                </div>

                {p.location && (
                  <div className="flex items-center space-x-1 text-xs text-slate-400 mt-2">
                    <MapPin className="w-3.5 h-3.5 text-red-400 shrink-0" />
                    <span>{p.location}</span>
                  </div>
                )}

                {/* Units stats */}
                <div className="mt-4 bg-slate-950/60 p-3 rounded-lg border border-slate-800 grid grid-cols-3 gap-2 text-center text-xs">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Total</div>
                    <div className="font-bold text-white mt-0.5">{p.totalUnits || 0}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Booked</div>
                    <div className="font-bold text-emerald-400 mt-0.5">{bookedCount}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Available</div>
                    <div className="font-bold text-blue-400 mt-0.5">{availableCount}</div>
                  </div>
                </div>

                <div className="mt-3 text-xs flex justify-between text-slate-400">
                  <span>Total Booking Value:</span>
                  <strong className="text-emerald-400 font-mono">{formatPKR(totalBookedValue)}</strong>
                </div>

                {p.notes && (
                  <p className="text-[11px] text-slate-400 mt-2 italic bg-slate-800/30 p-2 rounded border border-slate-700/50">
                    {p.notes}
                  </p>
                )}
              </div>

              {/* Bottom Actions */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                <span className="font-mono text-slate-500 text-[11px]">{p.id}</span>
                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => onEditProject(p)}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg transition border border-slate-700"
                    title="Edit"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteProject(p.id, p.name)}
                    className="p-1.5 bg-red-500/10 hover:bg-red-600 text-red-400 hover:text-white rounded-lg transition border border-red-500/20"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

