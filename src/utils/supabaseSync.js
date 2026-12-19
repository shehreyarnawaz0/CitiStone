// Supabase Cloud Sync Engine for Citi Stone ERP
// Handles multi-branch real-time synchronization with offline-first caching

export const SUPABASE_URL = 'https://mvnrvawtllqbebudrmdp.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_mrJtAtSXiMLSRJPljW9jsg_g78oMTz1';
export const SYNC_ROW_ID = 'citistone';

/**
 * Pull latest data from Supabase cloud
 * Returns parsed cloud data or null if offline/error
 */
export async function pullCloudData() {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7000);

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/company_sync?id=eq.${SYNC_ROW_ID}&select=*`, {
      method: 'GET',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      console.warn('Supabase pull response not OK:', res.status);
      return null;
    }

    const rows = await res.json();
    if (rows && rows.length > 0 && rows[0].data) {
      const rowData = rows[0].data;
      return {
        ...rowData,
        _cloudUpdatedAt: rows[0].updated_at,
        updatedAt: rowData.updatedAt || rows[0].updated_at,
      };
    }
    return null;
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn('Supabase pull network/offline:', err.message);
    return null;
  }
}

/**
 * Push data to Supabase cloud
 */
export async function pushCloudData(appData) {
  if (!appData) return { success: false };
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const nowIso = new Date().toISOString();
    const payload = {
      id: SYNC_ROW_ID,
      data: {
        settings: appData.settings,
        clients: appData.clients || [],
        receipts: appData.receipts || [],
        plotInventory: appData.plotInventory || [],
        deletedClientIds: appData.deletedClientIds || [],
        deletedReceiptIds: appData.deletedReceiptIds || [],
        deletedPlotIds: appData.deletedPlotIds || [],
        updatedAt: appData.updatedAt || nowIso,
      },
      updated_at: nowIso,
    };

    const res = await fetch(`${SUPABASE_URL}/rest/v1/company_sync`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      return { success: true, timestamp: payload.updated_at };
    }
    const text = await res.text();
    console.error('Supabase push error:', res.status, text);
    return { success: false, error: text };
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn('Supabase push network error:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Intelligent two-way merger:
 * Ensures receipts and clients from other branches are merged seamlessly without losing work,
 * protecting live receipts against stale tombstones.
 */
export function mergeCloudAndLocal(localData, cloudData) {
  if (!cloudData) return localData;
  if (!localData) return cloudData;

  const cloudTime = new Date(cloudData.updatedAt || cloudData._cloudUpdatedAt || 0).getTime();
  const localTime = new Date(localData.updatedAt || 0).getTime();

  // Helper: Check if local item was updated after cloud update
  const isRecentlyUpdatedLocally = (item) => {
    const t = new Date(item.updatedAt || item.createdAt || 0).getTime();
    return t > cloudTime;
  };

  // 1. Merge Receipts
  // Cloud receipts are active authoritative records. Keyed strictly by normalized receiptNumber
  // to guarantee zero duplication between cloud and local instances.
  const receiptMap = new Map();

  // Cloud receipts as baseline (keyed by normalized receiptNumber)
  for (const r of (cloudData.receipts || [])) {
    const key = (r.receiptNumber || r.id || '').trim().toUpperCase();
    if (key) {
      if (!receiptMap.has(key)) {
        receiptMap.set(key, r);
      } else {
        // Internal cloud duplicate: keep newest
        const cur = receiptMap.get(key);
        const rTime = new Date(r.updatedAt || r.createdAt || r.date || 0).getTime();
        const curTime = new Date(cur.updatedAt || cur.createdAt || cur.date || 0).getTime();
        if (rTime > curTime) receiptMap.set(key, r);
      }
    }
  }

  // Merge local receipts (keyed by normalized receiptNumber)
  for (const r of (localData.receipts || [])) {
    const key = (r.receiptNumber || r.id || '').trim().toUpperCase();
    if (!key) continue;

    if (!receiptMap.has(key)) {
      // Receipt is only in local:
      // If cloud was updated more recently and cloud explicitly marked it as deleted, respect deletion.
      const isCloudDeleted = (cloudData.deletedReceiptIds || []).some(
        d => String(d).trim().toUpperCase() === key
      );
      const rTime = new Date(r.updatedAt || r.createdAt || r.date || 0).getTime();

      if (!isCloudDeleted || rTime > cloudTime || isRecentlyUpdatedLocally(r)) {
        receiptMap.set(key, r);
      }
    } else {
      // Receipt is in both: Keep whichever has more recent updatedAt
      const cloudR = receiptMap.get(key);
      const rLocalTime = new Date(r.updatedAt || r.date || 0).getTime();
      const rCloudTime = new Date(cloudR.updatedAt || cloudR.date || 0).getTime();
      if (rLocalTime > rCloudTime) {
        receiptMap.set(key, r);
      }
    }
  }

  // 2. Merge Clients
  const clientMap = new Map();

  for (const c of (cloudData.clients || [])) {
    const key = c.id || `${c.name}_${c.phone}`;
    if (key) clientMap.set(key, c);
  }

  for (const c of (localData.clients || [])) {
    const key = c.id || `${c.name}_${c.phone}`;
    if (!key) continue;

    if (!clientMap.has(key)) {
      const isCloudDeleted = (cloudData.deletedClientIds || []).includes(c.id);
      const cTime = new Date(c.updatedAt || c.createdAt || 0).getTime();
      if (!isCloudDeleted || cTime > cloudTime || isRecentlyUpdatedLocally(c)) {
        clientMap.set(key, c);
      }
    } else {
      const cloudC = clientMap.get(key);
      const cLocalTime = new Date(c.updatedAt || c.createdAt || 0).getTime();
      const cCloudTime = new Date(cloudC.updatedAt || cloudC.createdAt || 0).getTime();
      if (cLocalTime > cCloudTime) {
        clientMap.set(key, c);
      }
    }
  }

  // 3. Merge Plot Inventory
  const plotMap = new Map();

  for (const p of (cloudData.plotInventory || [])) {
    const key = p.id || `${p.phase}_${p.plotNumber}_${p.block}`;
    if (key) plotMap.set(key, p);
  }

  for (const p of (localData.plotInventory || [])) {
    const key = p.id || `${p.phase}_${p.plotNumber}_${p.block}`;
    if (!key) continue;

    if (!plotMap.has(key)) {
      const isCloudDeleted = (cloudData.deletedPlotIds || []).includes(p.id);
      const pTime = new Date(p.updatedAt || p.createdAt || 0).getTime();
      if (!isCloudDeleted || pTime > cloudTime || isRecentlyUpdatedLocally(p)) {
        plotMap.set(key, p);
      }
    } else {
      const cloudP = plotMap.get(key);
      const pLocalTime = new Date(p.updatedAt || 0).getTime();
      const pCloudTime = new Date(cloudP.updatedAt || 0).getTime();
      if (pLocalTime > pCloudTime) {
        plotMap.set(key, p);
      }
    }
  }

  // 4. Merge Settings (prefer newer settings based on updatedAt)
  let mergedSettings = localData.settings || {};
  const localSettingTime = new Date(localData.settings?.updatedAt || 0).getTime();
  const cloudSettingTime = new Date(cloudData.settings?.updatedAt || 0).getTime();
  if (cloudSettingTime > localSettingTime) {
    mergedSettings = { ...(localData.settings || {}), ...(cloudData.settings || {}) };
  } else {
    mergedSettings = { ...(cloudData.settings || {}), ...(localData.settings || {}) };
  }

  const mergedReceipts = Array.from(receiptMap.values());
  const mergedClients = Array.from(clientMap.values());
  const mergedPlots = Array.from(plotMap.values());

  const liveReceiptKeys = new Set(mergedReceipts.map(r => r.id || r.receiptNumber));
  const liveClientKeys = new Set(mergedClients.map(c => c.id));
  const livePlotKeys = new Set(mergedPlots.map(p => p.id));

  // Purge any tombstones that match live records
  const allDeletedReceipts = new Set([
    ...(localData.deletedReceiptIds || []),
    ...(cloudData.deletedReceiptIds || []),
  ]);
  const allDeletedClients = new Set([
    ...(localData.deletedClientIds || []),
    ...(cloudData.deletedClientIds || []),
  ]);
  const allDeletedPlots = new Set([
    ...(localData.deletedPlotIds || []),
    ...(cloudData.deletedPlotIds || []),
  ]);

  return {
    ...localData,
    settings: mergedSettings,
    deletedClientIds: Array.from(allDeletedClients).filter(id => !liveClientKeys.has(id)),
    deletedReceiptIds: Array.from(allDeletedReceipts).filter(id => !liveReceiptKeys.has(id)),
    deletedPlotIds: Array.from(allDeletedPlots).filter(id => !livePlotKeys.has(id)),
    receipts: mergedReceipts,
    clients: mergedClients,
    plotInventory: mergedPlots,
    updatedAt: new Date(Math.max(cloudTime, localTime, Date.now())).toISOString(),
    _cloudUpdatedAt: cloudData._cloudUpdatedAt || cloudData.updatedAt || localData._cloudUpdatedAt,
  };
}
