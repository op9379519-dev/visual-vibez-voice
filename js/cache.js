/**
 * Local device persistence:
 * - API key & user settings stored strictly in localStorage (never hardcoded, never sent anywhere except Google AI Studio).
 * - Voice preview WAV blobs cached in IndexedDB so re-listening costs 0 API calls.
 * - Daily usage counter resets at Midnight Pacific Time (matches Google AI Studio RPD reset).
 */

window.VVVCache = (function () {
  const KEYS = {
    apiKey: 'vvv_gemini_api_key',
    settings: 'vvv_settings_v1',
    draft: 'vvv_draft_script',
    voice: 'vvv_selected_voice',
    style: 'vvv_selected_style',
    speed: 'vvv_speed',
    previewLang: 'vvv_preview_lang',
    usage: 'vvv_usage_daily',
    extendedVoices: 'vvv_extended_voices'
  };

  const DEFAULT_SETTINGS = {
    chunkSize: 3000,      // Preserves Free Tier 10 RPD quota
    rpmDelaySec: 21,      // Safe spacing for Free Tier 3 RPM when multi-chunking
    chunkGapMs: 250,      // Natural pause inserted between stitched chunks
    customStyle: ''       // Optional custom override for speech_metadata.style
  };

  const DB_NAME = 'vvv-previews-db';
  const STORE_NAME = 'previews';
  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        resolve(null);
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
    return dbPromise;
  }

  function previewKey(voiceId, langCode) {
    return `${voiceId}::${langCode}`;
  }

  async function getPreview(voiceId, langCode) {
    try {
      const db = await openDB();
      if (!db) return null;
      return await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(previewKey(voiceId, langCode));
        req.onsuccess = () => resolve(req.result ? req.result.wavBytes : null);
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  }

  async function savePreview(voiceId, langCode, wavBytes) {
    try {
      const db = await openDB();
      if (!db) return;
      await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({
          id: previewKey(voiceId, langCode),
          voiceId,
          langCode,
          wavBytes,
          savedAt: Date.now()
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // Ignore quota errors gracefully
    }
  }

  async function getAllPreviewKeys() {
    try {
      const db = await openDB();
      if (!db) return new Set();
      return await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAllKeys();
        req.onsuccess = () => resolve(new Set(req.result || []));
        req.onerror = () => resolve(new Set());
      });
    } catch {
      return new Set();
    }
  }

  async function clearAllPreviews() {
    try {
      const db = await openDB();
      if (!db) return;
      await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // ignore
    }
  }

  // Current date in America/Los_Angeles (matches Google AI Studio Midnight PT RPD reset)
  function getPacificDateKey() {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Los_Angeles',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function getUsageToday() {
    const today = getPacificDateKey();
    try {
      const raw = JSON.parse(localStorage.getItem(KEYS.usage) || '{}');
      if (raw.date === today) {
        return { date: today, count: Number(raw.count) || 0 };
      }
    } catch {
      // ignore
    }
    return { date: today, count: 0 };
  }

  function incrementUsage(delta = 1) {
    const u = getUsageToday();
    const next = { date: u.date, count: u.count + delta };
    try {
      localStorage.setItem(KEYS.usage, JSON.stringify(next));
    } catch {
      // ignore
    }
    return next;
  }

  function resetUsageCounter() {
    const next = { date: getPacificDateKey(), count: 0 };
    try {
      localStorage.setItem(KEYS.usage, JSON.stringify(next));
    } catch {
      // ignore
    }
    return next;
  }

  function getApiKey() {
    try {
      return (localStorage.getItem(KEYS.apiKey) || '').trim();
    } catch {
      return '';
    }
  }

  function setApiKey(key) {
    try {
      const trimmed = (key || '').trim();
      if (trimmed) {
        localStorage.setItem(KEYS.apiKey, trimmed);
      } else {
        localStorage.removeItem(KEYS.apiKey);
      }
    } catch {
      // ignore
    }
  }

  function getSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEYS.settings) || '{}');
      return { ...DEFAULT_SETTINGS, ...saved };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings(partial) {
    const next = { ...getSettings(), ...partial };
    try {
      localStorage.setItem(KEYS.settings, JSON.stringify(next));
    } catch {
      // ignore
    }
    return next;
  }

  function getExtendedVoices() {
    try {
      const parsed = JSON.parse(localStorage.getItem(KEYS.extendedVoices) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveExtendedVoices(list) {
    try {
      localStorage.setItem(KEYS.extendedVoices, JSON.stringify(list || []));
    } catch {
      // ignore
    }
  }

  return {
    KEYS,
    DEFAULT_SETTINGS,
    getApiKey,
    setApiKey,
    getSettings,
    saveSettings,
    getPreview,
    savePreview,
    getAllPreviewKeys,
    clearAllPreviews,
    previewKey,
    getUsageToday,
    incrementUsage,
    resetUsageCounter,
    getExtendedVoices,
    saveExtendedVoices,
    get: (k, fallback = '') => {
      try {
        const v = localStorage.getItem(k);
        return v === null ? fallback : v;
      } catch {
        return fallback;
      }
    },
    set: (k, v) => {
      try {
        localStorage.setItem(k, String(v));
      } catch {
        // ignore
      }
    }
  };
})();
