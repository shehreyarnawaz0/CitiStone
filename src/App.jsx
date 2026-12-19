import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import ReceiptGenerator from './components/ReceiptGenerator';
import SettingsView from './components/SettingsView';

import { fetchAppData, saveAppData, openPathInSystem, DEFAULT_SETTINGS, isElectron } from './utils/storage';
import { LOGO_TRANSPARENT_BASE64 } from './assets/logoBase64';

export default function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentTab, setCurrentTab] = useState('new-receipt');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // PWA Install Prompt state
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  // Notifications
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    async function init() {
      try {
        const localData = await fetchAppData();
        setData(localData || { settings: DEFAULT_SETTINGS, updatedAt: new Date().toISOString() });
      } catch (err) {
        console.error('Initialization error:', err);
        setData({ settings: DEFAULT_SETTINGS, updatedAt: new Date().toISOString() });
      } finally {
        setLoading(false);
      }
    }

    init();

    // Detect standalone installed PWA mode & iOS Safari
    if (typeof window !== 'undefined') {
      const standalone =
        window.matchMedia?.('(display-mode: standalone)')?.matches ||
        window.navigator.standalone === true;
      setIsInstalled(standalone);

      const ua = window.navigator.userAgent || '';
      const iOSDevice = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
      setIsIOS(iOSDevice);

      const handleBeforeInstall = (e) => {
        e.preventDefault();
        setDeferredPrompt(e);
      };
      const handleAppInstalled = () => {
        setIsInstalled(true);
        setDeferredPrompt(null);
      };

      window.addEventListener('beforeinstallprompt', handleBeforeInstall);
      window.addEventListener('appinstalled', handleAppInstalled);

      return () => {
        window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
        window.removeEventListener('appinstalled', handleAppInstalled);
      };
    }
  }, []);

  const showNotification = (notify) => {
    setNotification(notify);
    setTimeout(() => {
      setNotification((curr) => (curr === notify ? null : curr));
    }, 4500);
  };

  // Persist ONLY company settings & receipt sequence counter (no client data / no inventory)
  const handleSaveData = async (updatedData) => {
    const cleanData = {
      settings: updatedData?.settings || data?.settings || DEFAULT_SETTINGS,
      updatedAt: updatedData?.updatedAt || new Date().toISOString(),
    };
    setData(cleanData);
    await saveAppData(cleanData);
  };

  const handleOpenReceiptsFolder = () => {
    const folder = data?.settings?.receiptFolder;
    if (folder) {
      openPathInSystem(folder);
    } else {
      showNotification({
        type: 'info',
        message: 'No custom receipt folder configured.',
      });
    }
  };

  const handleInstallApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        showNotification({
          type: 'success',
          message: 'Citi Stone app installed!',
          sub: 'Launch it anytime from your home screen or desktop.',
        });
      }
      setDeferredPrompt(null);
      return;
    }

    if (isIOS && !isInstalled) {
      showNotification({
        type: 'info',
        message: 'Install on iPhone / iPad',
        sub: 'Tap the Share button in Safari, then choose "Add to Home Screen".',
      });
    }
  };

  const canInstall = !isElectron && !isInstalled && (Boolean(deferredPrompt) || isIOS);

  const handleNavigate = (tab) => {
    setCurrentTab(tab === 'settings' ? 'settings' : 'new-receipt');
    setMobileMenuOpen(false);
  };

  if (loading || !data) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-white text-slate-900 space-y-4">
        <div className="w-16 h-16 p-2 bg-slate-50 rounded-2xl border border-blue-200 animate-pulse flex items-center justify-center shadow-lg">
          <img src={LOGO_TRANSPARENT_BASE64} alt="Citi Stone" className="w-full h-full object-contain" />
        </div>
        <div className="text-center">
          <h2 className="text-lg font-bold tracking-wider text-slate-900">CITI STONE</h2>
          <p className="text-xs text-blue-700 font-bold uppercase tracking-widest mt-0.5">
            Properties & Construction
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen h-[100dvh] w-screen flex flex-col bg-[#f8fafc] text-slate-900 overflow-hidden font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Top App Navbar */}
      <Navbar
        onNavigate={handleNavigate}
        currentTab={currentTab}
        settings={data.settings}
        onOpenFolder={handleOpenReceiptsFolder}
        onToggleMenu={() => setMobileMenuOpen((v) => !v)}
        canInstall={canInstall}
        onInstallApp={handleInstallApp}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Sidebar (Desktop fixed + Mobile slide-over drawer) */}
        <Sidebar
          currentTab={currentTab}
          onNavigate={handleNavigate}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          canInstall={canInstall}
          onInstallApp={handleInstallApp}
        />

        {/* View Container */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-5 lg:p-7 bg-[#f8fafc] pb-8">
          {currentTab === 'new-receipt' && (
            <ReceiptGenerator
              data={data}
              onSaveData={handleSaveData}
              onNotify={showNotification}
            />
          )}

          {currentTab === 'settings' && (
            <SettingsView
              data={data}
              onSaveData={handleSaveData}
              onNotify={showNotification}
            />
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {notification && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-50 bg-white border border-blue-400 rounded-2xl p-4 shadow-xl flex items-start space-x-3 sm:max-w-sm text-slate-900">
          <div className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${notification.type === 'error' ? 'bg-red-500' : notification.type === 'info' ? 'bg-blue-500' : 'bg-emerald-500'}`}></div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900">{notification.message}</div>
            {notification.sub && (
              <div className="text-[11px] text-slate-500 mt-0.5 break-words">{notification.sub}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
