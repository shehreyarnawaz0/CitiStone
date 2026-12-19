import React from 'react';
import {
  Receipt,
  Settings,
  X,
  Download,
  ShieldCheck
} from 'lucide-react';

export default function Sidebar({
  currentTab,
  onNavigate,
  mobileOpen,
  onCloseMobile,
  canInstall,
  onInstallApp
}) {
  const navItems = [
    {
      id: 'new-receipt',
      label: 'New Payment Slip',
      icon: Receipt,
      highlight: true,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
    },
  ];

  const renderContent = () => (
    <>
      {/* Nav List */}
      <div className="p-3.5 space-y-1 overflow-y-auto flex-1">
        <div className="flex items-center justify-between px-3 py-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Navigation
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close menu"
            className="md:hidden p-1 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;

          if (item.highlight) {
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-bold text-xs transition duration-150 mb-2 mt-1 shadow-xs cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-blue-500/20'
                    : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-blue-600'}`} />
                  <span>{item.label}</span>
                </div>
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-extrabold ${isActive ? 'bg-white/20 text-white' : 'bg-blue-600 text-white'}`}>
                  PDF
                </span>
              </button>
            );
          }

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-semibold text-xs transition duration-150 cursor-pointer ${
                isActive
                  ? 'bg-white text-blue-700 shadow-xs border border-slate-200 font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-slate-500'}`} />
                <span>{item.label}</span>
              </div>
            </button>
          );
        })}

        <div className="mt-4 mx-1 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 space-y-1">
          <div className="flex items-center space-x-1.5 font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Private PDF Generator</span>
          </div>
          <p className="text-[10px] text-emerald-800/90 leading-relaxed">
            Client details are not stored or displayed on the portal. Slips download directly as PDF to your device.
          </p>
        </div>
      </div>

      {/* Footer Install & Locations */}
      <div className="p-3.5 border-t border-slate-200 bg-white space-y-3">
        {canInstall && (
          <button
            type="button"
            onClick={onInstallApp}
            className="w-full flex items-center justify-center space-x-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl py-2.5 transition shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Install App (Mobile / PC)</span>
          </button>
        )}

        <div className="text-[10px] text-slate-500 space-y-1">
          <div className="font-semibold text-slate-700">Citi Stone Branches:</div>
          <div>• Etihad Town Phase II (Main Blvd)</div>
          <div>• 34E Commercial Phase 1 (3rd Floor)</div>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden md:flex w-64 bg-slate-50 border-r border-slate-200 flex-col justify-between shrink-0 select-none">
        {renderContent()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-50 w-72 max-w-[82vw] bg-slate-50 border-r border-slate-200 flex flex-col justify-between shadow-2xl h-full select-none">
            {renderContent()}
          </aside>
        </div>
      )}
    </>
  );
}
