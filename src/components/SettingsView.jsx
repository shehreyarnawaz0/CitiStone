import React, { useState, useEffect } from 'react';
import {
  Settings,
  FolderOpen,
  Save,
  MapPin,
  ShieldCheck,
  Plus,
  Trash2,
  Smartphone
} from 'lucide-react';
import { selectDirectoryDialog, openPathInSystem, isElectron } from '../utils/storage';
import { LOGO_TRANSPARENT_BASE64 } from '../assets/logoBase64';

export default function SettingsView({ data, onSaveData, onNotify }) {
  const currentSettings = data?.settings || {};

  const [companyName, setCompanyName] = useState(currentSettings.companyName ?? 'CITI STONE');
  const [subTitle, setSubTitle] = useState(currentSettings.subTitle ?? 'PROPERTIES & CONSTRUCTION');

  // Dynamic Office Locations
  const getInitialOffices = () => {
    const s = currentSettings;
    if (Array.isArray(s.offices) && s.offices.length > 0) {
      return s.offices.map(o => (typeof o === 'string' ? o : o.address || '').trim()).filter(Boolean);
    }
    const def = [
      s.office1 ?? 'Etihad Town Phase II, Main Boulevard, Citi Stone',
      s.office2 ?? '34-E Commercial Plaza, Etihad Town Phase 1, 3rd Floor, Citi Stone',
      s.office3,
      s.office4
    ].map(o => (o || '').trim()).filter(Boolean);
    return def.length > 0 ? def : [
      'Etihad Town Phase II, Main Boulevard, Citi Stone',
      '34-E Commercial Plaza, Etihad Town Phase 1, 3rd Floor, Citi Stone'
    ];
  };

  const [offices, setOffices] = useState(getInitialOffices);

  const [phone1, setPhone1] = useState(currentSettings.phone1 ?? '0309-0009200');
  const [phone2, setPhone2] = useState(currentSettings.phone2 ?? '');
  const [phone3, setPhone3] = useState(currentSettings.phone3 ?? '');
  const [email, setEmail] = useState(currentSettings.email ?? 'info@citistonepk.com');
  const [website, setWebsite] = useState(currentSettings.website ?? 'www.citistonepk.com');

  const [receiptPrefix, setReceiptPrefix] = useState(currentSettings.receiptPrefix ?? 'CSP-');
  const [nextReceiptSeq, setNextReceiptSeq] = useState(String(currentSettings.nextReceiptSeq ?? 1001));
  const [receiptFolder, setReceiptFolder] = useState(currentSettings.receiptFolder ?? '');

  const [saving, setSaving] = useState(false);

  // Sync state when data.settings changes
  useEffect(() => {
    if (data?.settings) {
      const s = data.settings;
      if (s.companyName !== undefined) setCompanyName(s.companyName);
      if (s.subTitle !== undefined) setSubTitle(s.subTitle);
      if (s.offices && Array.isArray(s.offices) && s.offices.length > 0) {
        setOffices(s.offices.map(o => (typeof o === 'string' ? o : o.address || '').trim()).filter(Boolean));
      } else if (s.office1 || s.office2 || s.office3) {
        setOffices([s.office1, s.office2, s.office3, s.office4].map(o => (o || '').trim()).filter(Boolean));
      }
      if (s.phone1 !== undefined) setPhone1(s.phone1);
      if (s.phone2 !== undefined) setPhone2(s.phone2);
      if (s.phone3 !== undefined) setPhone3(s.phone3);
      if (s.email !== undefined) setEmail(s.email);
      if (s.website !== undefined) setWebsite(s.website);
      if (s.receiptPrefix !== undefined) setReceiptPrefix(s.receiptPrefix);
      if (s.nextReceiptSeq !== undefined) setNextReceiptSeq(String(s.nextReceiptSeq));
      if (s.receiptFolder !== undefined) setReceiptFolder(s.receiptFolder);
    }
  }, [data?.settings]);

  const handleAddOffice = () => {
    setOffices(prev => [...prev, '']);
  };

  const handleRemoveOffice = (index) => {
    if (offices.length <= 1) {
      alert('At least one office location is required.');
      return;
    }
    setOffices(prev => prev.filter((_, i) => i !== index));
  };

  const handleOfficeChange = (index, value) => {
    setOffices(prev => {
      const updated = [...prev];
      updated[index] = value;
      return updated;
    });
  };

  const handleSelectFolder = async () => {
    const selected = await selectDirectoryDialog();
    if (selected) {
      setReceiptFolder(selected);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanOffices = offices.map(o => o.trim()).filter(Boolean);
      const parsedSeq = Math.max(1, parseInt(nextReceiptSeq, 10) || 1001);
      const updatedSettings = {
        ...currentSettings,
        companyName: companyName.trim(),
        subTitle: subTitle.trim(),
        offices: cleanOffices,
        office1: cleanOffices[0] || '',
        office2: cleanOffices[1] || '',
        office3: cleanOffices[2] || '',
        office4: cleanOffices[3] || '',
        phone1: phone1.trim(),
        phone2: phone2.trim(),
        phone3: phone3.trim(),
        email: email.trim(),
        website: website.trim(),
        receiptPrefix: receiptPrefix.trim(),
        nextReceiptSeq: parsedSeq,
        receiptFolder: receiptFolder.trim(),
        updatedAt: new Date().toISOString(),
      };

      await onSaveData({ settings: updatedSettings });
      onNotify?.({
        type: 'success',
        message: 'Settings updated successfully!',
      });
    } catch (err) {
      alert('Error saving settings: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto text-slate-900">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center space-x-2">
            <Settings className="w-5 h-5 text-blue-600" />
            <span>Company Profile & Locations</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure Citi Stone office locations, contact numbers, and receipt numbering.
          </p>
        </div>
      </div>

      {/* Privacy & PWA Mode Card */}
      <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border-2 border-emerald-300 rounded-2xl p-5 shadow-xs space-y-3">
        <div className="flex items-start space-x-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
              Direct PDF Mode (No Client Data on Portal)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              Plot inventory, client directory, and payment slip history have been removed from the portal.
              Every generated slip downloads directly as a crisp A4 PDF to your desktop or mobile device without storing client data.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-emerald-200/60 text-xs">
          <div className="bg-white/80 p-2.5 rounded-xl border border-emerald-100">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">Client Data Storage</span>
            <span className="font-extrabold text-emerald-700">None (Privacy First)</span>
          </div>
          <div className="bg-white/80 p-2.5 rounded-xl border border-emerald-100">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">PDF Output</span>
            <span className="font-extrabold text-blue-700">Direct Download (.pdf)</span>
          </div>
          <div className="bg-white/80 p-2.5 rounded-xl border border-emerald-100 flex items-center space-x-2">
            <Smartphone className="w-4 h-4 text-slate-600 shrink-0" />
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase block">PWA Ready</span>
              <span className="font-bold text-slate-900">Mobile & Desktop</span>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Company Header Branding */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center space-x-3.5 pb-3 border-b border-slate-200">
            <div className="w-12 h-12 rounded-xl bg-slate-50 p-1 border border-slate-200 flex items-center justify-center">
              <img src={LOGO_TRANSPARENT_BASE64} alt="Citi Stone" className="w-full h-full object-contain" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Company Identity</h3>
              <p className="text-xs text-slate-500">Printed on the header of all generated PDF payment slips</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Company Name</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-extrabold text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Subtitle / Tagline</label>
              <input
                type="text"
                value={subTitle}
                onChange={(e) => setSubTitle(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-blue-700 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Office Locations (Dynamic multiple locations) */}
          <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-blue-200">
              <div className="text-xs font-extrabold text-blue-800 uppercase tracking-wider flex items-center space-x-1.5">
                <MapPin className="w-3.5 h-3.5" />
                <span>Citi Stone Office Locations</span>
              </div>
              <button
                type="button"
                onClick={handleAddOffice}
                className="flex items-center space-x-1 text-xs font-bold text-blue-700 hover:text-blue-900 bg-white hover:bg-blue-100 border border-blue-300 px-3 py-1.5 rounded-lg transition cursor-pointer shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Office</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {offices.map((addr, idx) => (
                <div key={idx} className="flex items-center space-x-2">
                  <div className="w-16 sm:w-20 shrink-0">
                    <span className="text-xs font-bold text-slate-700">Office {idx + 1}:</span>
                  </div>
                  <input
                    type="text"
                    value={addr}
                    placeholder={`e.g. Office address ${idx + 1}...`}
                    onChange={(e) => handleOfficeChange(idx, e.target.value)}
                    className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                  {offices.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOffice(idx)}
                      title="Remove this location"
                      className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Phone 1 (Primary)</label>
              <input
                type="text"
                value={phone1}
                placeholder="e.g. 0304-4568287"
                onChange={(e) => setPhone1(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Phone 2 (Optional)</label>
              <input
                type="text"
                value={phone2}
                placeholder="Leave blank if none"
                onChange={(e) => setPhone2(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Phone 3 (Optional)</label>
              <input
                type="text"
                value={phone3}
                placeholder="Leave blank if none"
                onChange={(e) => setPhone3(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Official Email</label>
              <input
                type="email"
                value={email}
                placeholder="info@citistonepk.com"
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Official Website</label>
              <input
                type="text"
                value={website}
                placeholder="www.citistonepk.com"
                onChange={(e) => setWebsite(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-blue-700 font-bold focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="col-span-full -mt-2">
              <span className="text-[11px] text-slate-500 font-medium">
                Note: Agar aap sirf 1 number rakhna chahte hain to Phone 2 aur Phone 3 ko khali (blank) chhor dein. Slip par sirf Phone 1 print hoga.
              </span>
            </div>
          </div>
        </div>

        {/* Receipt Numbering & Desktop PDF Folder */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="pb-2 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              PDF Receipt Settings
            </h3>
            <p className="text-xs text-slate-500">
              {isElectron
                ? 'Choose the default folder on your computer where PDF slips are saved.'
                : 'PDFs download directly to your browser Downloads folder (desktop or mobile).'}
            </p>
          </div>

          {isElectron && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                PDF Storage Folder (Desktop App)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={receiptFolder}
                  onChange={(e) => setReceiptFolder(e.target.value)}
                  placeholder="e.g. C:\Users\Shehreyar\Documents\CitiStone_Receipts"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-blue-700 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleSelectFolder}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-300 flex items-center space-x-1 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-amber-600" />
                    <span>Browse...</span>
                  </button>
                  {receiptFolder && (
                    <button
                      type="button"
                      onClick={() => openPathInSystem(receiptFolder)}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-2 rounded-xl text-xs font-bold border border-slate-300 cursor-pointer"
                    >
                      Open
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Receipt Number Prefix</label>
              <input
                type="text"
                value={receiptPrefix}
                onChange={(e) => setReceiptPrefix(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Next Receipt Number</label>
              <input
                type="number"
                min="1"
                value={nextReceiptSeq}
                onChange={(e) => setNextReceiptSeq(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-blue-700 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-3 px-6 rounded-xl shadow-md transition cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
