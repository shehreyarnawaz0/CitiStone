import React from 'react';
import {
  Receipt,
  FolderOpen,
  Calendar,
  MapPin,
  Menu,
  Download,
  ShieldCheck
} from 'lucide-react';
import { LOGO_TRANSPARENT_BASE64 } from '../assets/logoBase64';
import { isElectron } from '../utils/storage';

export default function Navbar({
  onNavigate,
  currentTab,
  settings,
  onOpenFolder,
  onToggleMenu,
  canInstall,
  onInstallApp
}) {
  const [updateInfo, setUpdateInfo] = React.useState(null);

  React.useEffect(() => {
    if (typeof window !== 'undefined' && window.electronAPI?.onUpdateDownloaded) {
      window.electronAPI.onUpdateDownloaded((info) => {
        setUpdateInfo(info);
      });
    }
  }, []);

  const todayStr = new Date().toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-3 sm:px-5 select-none shrink-0 z-30 shadow-xs">
      {/* Left: Mobile Menu + Brand / Logo */}
      <div className="flex items-center space-x-2.5 sm:space-x-3.5 min-w-0">
        <button
          type="button"
          onClick={onToggleMenu}
          aria-label="Open menu"
          className="md:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 border border-slate-200 shrink-0 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center bg-slate-50 rounded-xl border border-blue-500/20 p-1 shadow-xs shrink-0">
          <img src={LOGO_TRANSPARENT_BASE64} alt="Citi Stone" className="w-full h-full object-contain" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center space-x-2">
            <span className="font-extrabold text-sm sm:text-base tracking-wider text-slate-900 truncate">
              {settings?.companyName || 'CITI STONE'}
            </span>
          </div>
          <div className="text-[10px] sm:text-[11px] text-blue-700 font-bold tracking-wider uppercase truncate">
            {settings?.subTitle || 'PROPERTIES & CONSTRUCTION'}
          </div>
        </div>
      </div>

      {/* Right Quick Actions */}
      <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
        <div className="hidden xl:flex items-center space-x-2 text-xs text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
          <MapPin className="w-3.5 h-3.5 text-blue-600" />
          <span className="font-medium">Etihad Town Phase II & Phase 1</span>
        </div>

        <div className="hidden lg:flex items-center space-x-2 text-xs text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
          <Calendar className="w-3.5 h-3.5 text-blue-600" />
          <span className="font-semibold">{todayStr}</span>
        </div>

        <div
          title="No client data is stored on the portal. Slips are saved directly as PDF on your device."
          className="hidden sm:flex items-center space-x-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Direct PDF Mode</span>
        </div>

        {/* Silent Update Notification Pill (Electron) */}
        {updateInfo && (
          <button
            onClick={() => window.electronAPI?.restartAndInstall?.()}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-emerald-400 bg-emerald-50 text-emerald-800 font-extrabold text-[11px] animate-pulse hover:bg-emerald-100 transition shadow-xs cursor-pointer"
            title="Click to restart and apply new version"
          >
            <span>Update Ready</span>
          </button>
        )}

        {/* PWA Install Button (Web / Mobile) */}
        {canInstall && (
          <button
            type="button"
            onClick={onInstallApp}
            className="flex items-center space-x-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Install App</span>
            <span className="sm:hidden">Install</span>
          </button>
        )}

        <button
          onClick={() => onNavigate('new-receipt')}
          className={`hidden sm:flex items-center space-x-1.5 text-xs font-bold px-4 py-2 rounded-xl transition shadow-sm cursor-pointer ${
            currentTab === 'new-receipt'
              ? 'bg-blue-600 text-white shadow-blue-500/25 ring-2 ring-blue-500/30'
              : 'bg-blue-600 hover:bg-blue-700 text-white hover:shadow-md'
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>New Payment Slip</span>
        </button>

        {isElectron && (
          <button
            onClick={onOpenFolder}
            title="Open Saved PDF Receipts Folder"
            className="flex items-center space-x-1.5 text-xs text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-xl border border-slate-300 font-medium transition cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5 text-amber-600" />
            <span className="hidden md:inline">Receipts Folder</span>
          </button>
        )}
      </div>
    </header>
  );
}
