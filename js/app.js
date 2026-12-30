/**
 * Visual Vibez Voice — Main Studio Controller
 * Connects UI, IndexedDB voice preview cache, Hindi/Gujarati chunker,
 * Gemini 3.8 Flash TTS API client, WSOLA speed stretch, and WAV/MP3 export.
 */

(function () {
  'use strict';

  const STYLE_ICONS = {
    smile: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>`,
    zap: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    moon: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
    mic: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`
  };

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  const els = {
    usagePill: $('usage-pill'),
    usageText: $('usage-text'),
    openSettingsBtn: $('open-settings-btn'),
    keyDot: $('key-dot'),
    noKeyStrip: $('no-key-strip'),
    stripOpenSettings: $('strip-open-settings'),
    installStrip: $('install-strip'),
    installPwaBtn: $('install-pwa-btn'),

    errorBanner: $('error-banner'),
    errorTitle: $('error-title'),
    errorMessage: $('error-message'),
    errorCloseBtn: $('error-close-btn'),
    errorSettingsBtn: $('error-settings-btn'),
    errorRetryBtn: $('error-retry-btn'),
    errorQuotaLink: $('error-quota-link'),
    errorDetailsWrap: $('error-details-wrap'),
    errorRaw: $('error-raw'),

    scriptInput: $('script-input'),
    scriptLangBadge: $('script-lang-badge'),
    sampleHiBtn: $('sample-hi-btn'),
    sampleGuBtn: $('sample-gu-btn'),
    pasteBtn: $('paste-btn'),
    clearBtn: $('clear-btn'),
    charCount: $('char-count'),
    wordCount: $('word-count'),
    estDuration: $('est-duration'),
    chunkCount: $('chunk-count'),
    chunkNotice: $('chunk-notice'),

    voiceSelect: $('voice-select'),
    previewVoiceBtn: $('preview-voice-btn'),
    previewBtnText: $('preview-btn-text'),
    previewStatusBadge: $('preview-status-badge'),
    voiceNote: $('voice-note'),
    plangHi: $('plang-hi'),
    plangGu: $('plang-gu'),

    styleGrid: $('style-grid'),
    customStyleInput: $('custom-style-input'),

    speedSlider: $('speed-slider'),
    speedReadout: $('speed-readout'),

    chunkProgressPanel: $('chunk-progress-panel'),
    progressSummary: $('progress-summary'),
    progressBarFill: $('progress-bar-fill'),
    progressStatusText: $('progress-status-text'),
    chunkList: $('chunk-list'),
    resumeChunksBtn: $('resume-chunks-btn'),

    playerPanel: $('player-panel'),
    audioMetaBadge: $('audio-meta-badge'),
    waveformBox: $('waveform-box'),
    waveformCanvas: $('waveform-canvas'),
    currentTime: $('current-time'),
    totalTime: $('total-time'),
    playerSpeedNote: $('player-speed-note'),
    skipBackBtn: $('skip-back-btn'),
    skipFwdBtn: $('skip-fwd-btn'),
    playPauseBtn: $('play-pause-btn'),
    playIcon: $('play-icon'),
    pauseIcon: $('pause-icon'),
    playBtnLabel: $('play-btn-label'),
    downloadMp3Btn: $('download-mp3-btn'),
    downloadWavBtn: $('download-wav-btn'),
    shareAudioBtn: $('share-audio-btn'),
    exportStatus: $('export-status'),

    generateBtn: $('generate-btn'),
    genIcon: $('gen-icon'),
    genSpinner: $('gen-spinner'),
    generateBtnLabel: $('generate-btn-label'),

    settingsBackdrop: $('settings-backdrop'),
    closeSettingsBtn: $('close-settings-btn'),
    apiKeyInput: $('api-key-input'),
    toggleKeyVisBtn: $('toggle-key-vis-btn'),
    saveKeyBtn: $('save-key-btn'),
    testKeyBtn: $('test-key-btn'),
    clearKeyBtn: $('clear-key-btn'),
    keyTestStatus: $('key-test-status'),
    chunkSizeSelect: $('chunk-size-select'),
    rpmDelaySelect: $('rpm-delay-select'),
    chunkGapSelect: $('chunk-gap-select'),
    voiceSearchInput: $('voice-search-input'),
    loadVoicesBtn: $('load-voices-btn'),
    voicesLoadStatus: $('voices-load-status'),
    settingsUsageCount: $('settings-usage-count'),
    resetUsageBtn: $('reset-usage-btn'),
    cachedPreviewsCount: $('cached-previews-count'),
    clearCacheBtn: $('clear-cache-btn'),

    toast: $('toast'),
    audioPlayer: $('audio-player')
  };

  // App state
  const state = {
    selectedVoice: VVVCache.get(VVVCache.KEYS.voice, 'Puck'),
    selectedStyle: VVVCache.get(VVVCache.KEYS.style, 'funny'),
    speed: parseFloat(VVVCache.get(VVVCache.KEYS.speed, '1.00')) || 1.0,
    previewLang: VVVCache.get(VVVCache.KEYS.previewLang, 'hi'),
    settings: VVVCache.getSettings(),
    extendedVoices: VVVCache.getExtendedVoices(),
    cachedPreviewKeys: new Set(),

    // Generation state
    isGenerating: false,
    abortController: null,
    jobSignature: '',
    chunkJobs: [], // { index, text, status: 'pending'|'active'|'done'|'error', audio?: {wavBytes, mimeType}, errText?: string }

    // Output master audio (1.0x raw stitched PCM from Gemini)
    masterPcm: null,
    masterSampleRate: 24000,
    masterBlobUrl: null,
    masterFileMeta: null,
    peaks: [],

    // Preview playback
    previewAudio: new Audio(),
    previewUrl: null,
    isPreviewPlaying: false,

    // Deferred PWA install prompt
    deferredPrompt: null,
    retryAction: null,
    toastTimer: null
  };

  /* ───────────── Toast Helper ───────────── */
  function showToast(msg, duration = 2600) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, duration);
  }

  /* ───────────── Error Banner ───────────── */
  function hideError() {
    els.errorBanner.hidden = true;
    state.retryAction = null;
  }

  function showError(vvvErr, retryFn = null) {
    const err = vvvErr || {
      kind: 'unknown',
      title: 'कुछ गड़बड़ हो गई',
      message: 'कृपया दोबारा कोशिश करें।',
      raw: ''
    };
    els.errorTitle.textContent = err.title;
    els.errorMessage.textContent = err.message;
    els.errorSettingsBtn.hidden = !['no_key', 'auth', 'forbidden', 'quota_daily', 'quota_tpm'].includes(err.kind);
    els.errorQuotaLink.hidden = !['quota_daily', 'quota_rpm', 'quota_tpm', 'forbidden'].includes(err.kind);
    els.errorRetryBtn.hidden = !retryFn;
    state.retryAction = retryFn;

    if (err.raw) {
      els.errorRaw.textContent = err.raw;
      els.errorDetailsWrap.hidden = false;
    } else {
      els.errorDetailsWrap.hidden = true;
    }

    els.errorBanner.hidden = false;
    els.errorBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* ───────────── API Key & Usage UI ───────────── */
  function syncKeyAndUsageUI() {
    const hasKey = Boolean(VVVCache.getApiKey());
    els.noKeyStrip.hidden = hasKey;
    els.keyDot.classList.toggle('ready', hasKey);

    const usage = VVVCache.getUsageToday();
    els.usageText.textContent = `${usage.count}/10`;
    els.settingsUsageCount.textContent = String(usage.count);
    els.usagePill.classList.remove('warn', 'limit');
    if (usage.count >= 10) {
      els.usagePill.classList.add('limit');
    } else if (usage.count >= 7) {
      els.usagePill.classList.add('warn');
    }
  }

  async function refreshPreviewCacheState() {
    state.cachedPreviewKeys = await VVVCache.getAllPreviewKeys();
    els.cachedPreviewsCount.textContent = String(state.cachedPreviewKeys.size);
    updatePreviewBadge();
  }

  function updatePreviewBadge() {
    const key = VVVCache.previewKey(state.selectedVoice, state.previewLang);
    const cached = state.cachedPreviewKeys.has(key);
    els.previewStatusBadge.textContent = cached ? '✓ सेव्ड • 0 API call' : 'पहली बार 1 API call';
    els.previewStatusBadge.classList.toggle('cache-ready', cached);
  }

  /* ───────────── Voices Dropdown ───────────── */
  function getAllVoices() {
    const base = window.VVV_PREBUILT_VOICES || [];
    const seen = new Set(base.map((v) => v.id));
    const extras = (state.extendedVoices || []).filter((v) => v.id && !seen.has(v.id));
    return [...base, ...extras];
  }

  function renderVoicesDropdown() {
    const voices = getAllVoices();
    const groups = new Map();
    for (const v of voices) {
      const g = v.group || 'Voices';
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(v);
    }

    els.voiceSelect.innerHTML = '';
    for (const [groupName, items] of groups.entries()) {
      const optgroup = document.createElement('optgroup');
      optgroup.label = groupName;
      for (const v of items) {
        const opt = document.createElement('option');
        opt.value = v.id;
        opt.textContent = v.trait ? `${v.name} — ${v.trait}` : v.name;
        optgroup.appendChild(opt);
      }
      els.voiceSelect.appendChild(optgroup);
    }

    const exists = voices.some((v) => v.id === state.selectedVoice);
    if (!exists) state.selectedVoice = 'Puck';
    els.voiceSelect.value = state.selectedVoice;
    updateVoiceNote();
    updatePreviewBadge();
  }

  function updateVoiceNote() {
    const v = getAllVoices().find((item) => item.id === state.selectedVoice);
    els.voiceNote.textContent = v?.note || v?.trait || 'Google AI Studio Voice';
  }

  /* ───────────── Style Cards ───────────── */
  function renderStyleGrid() {
    const styles = window.VVV_STYLES || [];
    els.styleGrid.innerHTML = '';
    for (const s of styles) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `style-card${s.id === state.selectedStyle ? ' active' : ''}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(s.id === state.selectedStyle));
      btn.dataset.styleId = s.id;
      btn.innerHTML = `
        <span class="style-icon-box" aria-hidden="true">${STYLE_ICONS[s.icon] || STYLE_ICONS.mic}</span>
        <span class="style-text">
          <span class="style-title">${s.label}</span>
          <span class="style-sub">${s.sub}</span>
        </span>
      `;
      btn.addEventListener('click', () => {
        state.selectedStyle = s.id;
        VVVCache.set(VVVCache.KEYS.style, s.id);
        renderStyleGrid();
      });
      els.styleGrid.appendChild(btn);
    }
  }

  function getActiveStylePrompt() {
    const custom = (els.customStyleInput.value || '').trim();
    if (custom) return custom;
    const preset = (window.VVV_STYLES || []).find((s) => s.id === state.selectedStyle);
    return preset ? preset.prompt : 'natural, clear, expressive voiceover delivery';
  }

  /* ───────────── Script Stats & Analyzer ───────────── */
  function updateScriptStats() {
    const text = els.scriptInput.value || '';
    const trimmed = text.trim();
    const chars = trimmed.length;
    const words = VVVChunker.countWords(trimmed);
    const estSec = VVVChunker.estimateDurationSeconds(trimmed) / (state.speed || 1);
    const scriptInfo = VVVChunker.detectScript(trimmed);
    const chunks = VVVChunker.chunkScript(trimmed, state.settings.chunkSize);

    els.charCount.textContent = chars.toLocaleString('en-IN');
    els.wordCount.textContent = words.toLocaleString('en-IN');
    els.estDuration.textContent = `~${VVVChunker.formatDuration(estSec)}`;
    els.chunkCount.textContent = String(chunks.length);
    els.scriptLangBadge.textContent = scriptInfo.label;

    if (chunks.length > 1) {
      els.chunkNotice.textContent = `लंबी स्क्रिप्ट: यह ${chunks.length} टुकड़ों में बनकर एक सिंगल फाइल में जुड़ जाएगी (= ${chunks.length} API calls)।`;
      els.chunkNotice.hidden = false;
      if (!state.isGenerating) {
        els.generateBtnLabel.textContent = `वॉइसओवर बनाएँ (${chunks.length} टुकड़े)`;
      }
    } else {
      els.chunkNotice.hidden = true;
      if (!state.isGenerating) {
        els.generateBtnLabel.textContent = 'वॉइसओवर बनाएँ';
      }
    }

    VVVCache.set(VVVCache.KEYS.draft, text);
  }

  /* ───────────── Speed Control ───────────── */
  function applySpeed(nextSpeed, persist = true) {
    const clamped = Math.max(0.7, Math.min(1.6, Math.round(Number(nextSpeed) * 20) / 20));
    state.speed = clamped;
    const label = `${clamped.toFixed(2)}×`;
    els.speedSlider.value = clamped.toFixed(2);
    els.speedReadout.textContent = label;
    els.playerSpeedNote.textContent = `Speed ${label}`;

    // Real-time pitch-preserving playback rate (0 extra API call)
    const audio = els.audioPlayer;
    audio.playbackRate = clamped;
    if ('preservesPitch' in audio) audio.preservesPitch = true;
    if ('mozPreservesPitch' in audio) audio.mozPreservesPitch = true;
    if ('webkitPreservesPitch' in audio) audio.webkitPreservesPitch = true;

    // Update effective displayed total duration
    if (state.masterPcm) {
      const effSec = state.masterPcm.length / state.masterSampleRate / clamped;
      els.totalTime.textContent = VVVChunker.formatDuration(effSec);
      const curEff = (audio.currentTime || 0) / clamped;
      els.currentTime.textContent = VVVChunker.formatDuration(curEff);
    }

    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.classList.toggle('active', Math.abs(parseFloat(btn.dataset.speed) - clamped) < 0.01);
    });

    if (persist) VVVCache.set(VVVCache.KEYS.speed, clamped.toFixed(2));
    updateScriptStats();
  }

  /* ───────────── Voice Preview (with IndexedDB Cache) ───────────── */
  function stopPreviewAudio() {
    state.previewAudio.pause();
    state.previewAudio.currentTime = 0;
    state.isPreviewPlaying = false;
    els.previewVoiceBtn.classList.remove('playing');
    els.previewBtnText.textContent = 'सुनें';
  }

  async function playPreviewBytes(wavBytes) {
    stopPreviewAudio();
    els.audioPlayer.pause();
    if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);

    const blob = new Blob([wavBytes], { type: 'audio/wav' });
    state.previewUrl = URL.createObjectURL(blob);
    state.previewAudio.src = state.previewUrl;
    state.isPreviewPlaying = true;
    els.previewVoiceBtn.classList.add('playing');
    els.previewBtnText.textContent = 'Stop';

    try {
      await state.previewAudio.play();
    } catch {
      stopPreviewAudio();
    }
  }

  state.previewAudio.addEventListener('ended', stopPreviewAudio);
  state.previewAudio.addEventListener('error', stopPreviewAudio);

  async function handlePreviewVoice() {
    hideError();
    if (state.isPreviewPlaying) {
      stopPreviewAudio();
      return;
    }

    const voiceId = state.selectedVoice;
    const lang = state.previewLang || 'hi';

    // Check IndexedDB cache first (0 API calls!)
    const cached = await VVVCache.getPreview(voiceId, lang);
    if (cached && cached.byteLength > 0) {
      await playPreviewBytes(new Uint8Array(cached));
      return;
    }

    const apiKey = VVVCache.getApiKey();
    if (!apiKey) {
      showError({
        kind: 'no_key',
        title: 'पहले API Key डालें',
        message: 'नई आवाज़ का preview सुनने के लिए Settings (⚙️) में जाकर अपनी Google AI Studio API Key जोड़ें। एक बार सुनने के बाद वह फ़ोन में सेव हो जाएगी।',
        raw: ''
      });
      return;
    }

    els.previewVoiceBtn.disabled = true;
    els.previewBtnText.textContent = 'लोड...';

    try {
      const text = window.VVV_PREVIEW_LINES[lang] || window.VVV_PREVIEW_LINES.hi;
      const result = await VVVApi.synthesize({
        apiKey,
        text,
        voice: voiceId,
        style: 'warm, clear, natural friendly studio preview'
      });

      VVVCache.incrementUsage(1);
      syncKeyAndUsageUI();

      // Convert to clean WAV bytes for durable caching
      const parsed = VVVAudio.parseAudioToPcm16(result.wavBytes, result.mimeType);
      const wavBlob = VVVAudio.encodeWav(parsed.pcm, parsed.sampleRate);
      const arrayBuf = await wavBlob.arrayBuffer();
      const wavBytes = new Uint8Array(arrayBuf);

      await VVVCache.savePreview(voiceId, lang, wavBytes);
      await refreshPreviewCacheState();
      await playPreviewBytes(wavBytes);
    } catch (err) {
      showError(err.vvvError || VVVApi.mapErrorToHindi(err.status || 0, err.message, false), handlePreviewVoice);
    } finally {
      els.previewVoiceBtn.disabled = false;
      if (!state.isPreviewPlaying) els.previewBtnText.textContent = 'सुनें';
    }
  }

  /* ───────────── Waveform Canvas ───────────── */
  function drawWaveform(progress = 0) {
    const canvas = els.waveformCanvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || 300;
    const height = 68;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const bars = state.peaks.length > 0 ? state.peaks : new Array(60).fill(0.18);
    const count = bars.length;
    const gap = 2.5;
    const barW = Math.max(2, (width - gap * (count - 1)) / count);
    const midY = height / 2;

    for (let i = 0; i < count; i++) {
      const ratio = i / count;
      const h = Math.max(6, bars[i] * (height - 10));
      const x = i * (barW + gap);
      const y = midY - h / 2;

      ctx.fillStyle = ratio <= progress ? '#FF8B47' : 'rgba(255, 255, 255, 0.2)';
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(x, y, barW, h, barW / 2);
      } else {
        ctx.rect(x, y, barW, h);
      }
      ctx.fill();
    }
  }

  /* ───────────── Chunk Progress Renderer ───────────── */
  function renderChunkQueue(statusText = '', showResume = false) {
    const jobs = state.chunkJobs;
    if (jobs.length === 0) {
      els.chunkProgressPanel.hidden = true;
      return;
    }

    els.chunkProgressPanel.hidden = false;
    const doneCount = jobs.filter((j) => j.status === 'done').length;
    els.progressSummary.textContent = `${doneCount} / ${jobs.length}`;
    const pct = Math.round((doneCount / jobs.length) * 100);
    els.progressBarFill.style.width = `${pct}%`;

    if (statusText) {
      els.progressStatusText.textContent = statusText;
    }

    els.chunkList.innerHTML = '';
    for (const job of jobs) {
      const row = document.createElement('div');
      row.className = `chunk-row ${job.status}`;
      const previewText = job.text.replace(/\s+/g, ' ').slice(0, 48);
      const stateLabel =
        job.status === 'done'
          ? '✓ तैयार'
          : job.status === 'active'
          ? '⏳ बन रहा...'
          : job.status === 'error'
          ? '⚠ रुका'
          : 'कतार में';

      row.innerHTML = `
        <div class="chunk-meta">
          <strong>टुकड़ा ${job.index + 1} • ${job.text.length} अक्षर</strong>
          <span>${previewText}${job.text.length > 48 ? '…' : ''}</span>
        </div>
        <span class="chunk-state">${stateLabel}</span>
      `;
      els.chunkList.appendChild(row);
    }

    els.resumeChunksBtn.hidden = !showResume;
  }

  function sleepWithCountdown(seconds, labelPrefix, signal) {
    return new Promise((resolve, reject) => {
      if (seconds <= 0) return resolve();
      let left = Math.ceil(seconds);
      const tick = () => {
        if (signal?.aborted) {
          clearInterval(timer);
          return reject(new DOMException('Aborted', 'AbortError'));
        }
        if (left <= 0) {
          clearInterval(timer);
          return resolve();
        }
        renderChunkQueue(`${labelPrefix} (${left}s)...`, false);
        left -= 1;
      };
      tick();
      const timer = setInterval(tick, 1000);
      signal?.addEventListener('abort', () => {
        clearInterval(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      }, { once: true });
    });
  }

  /* ───────────── Main Generation Pipeline ───────────── */
  function setGeneratingUI(active) {
    state.isGenerating = active;
    els.generateBtn.classList.toggle('generating', active);
    els.genIcon.hidden = active;
    els.genSpinner.hidden = !active;
    if (active) {
      els.generateBtnLabel.textContent = 'रोकें (Stop)';
    } else {
      updateScriptStats();
    }
  }

  async function finalizeStitchedAudio() {
    const readyAudio = state.chunkJobs.filter((j) => j.status === 'done' && j.audio).map((j) => j.audio);
    if (readyAudio.length === 0) return;

    renderChunkQueue('सभी टुकड़े एक फाइल में जोड़े जा रहे हैं...', false);
    const stitched = VVVAudio.stitchChunks(readyAudio, Number(state.settings.chunkGapMs) || 0);

    state.masterPcm = stitched.pcm;
    state.masterSampleRate = stitched.sampleRate;
    state.peaks = VVVAudio.extractPeaks(stitched.pcm, 64);

    if (state.masterBlobUrl) URL.revokeObjectURL(state.masterBlobUrl);
    const wavBlob = VVVAudio.encodeWav(stitched.pcm, stitched.sampleRate);
    state.masterBlobUrl = URL.createObjectURL(wavBlob);

    state.masterFileMeta = {
      voice: state.selectedVoice,
      style: state.selectedStyle,
      chunks: readyAudio.length
    };

    const audio = els.audioPlayer;
    audio.src = state.masterBlobUrl;
    audio.load();
    applySpeed(state.speed, false);

    els.audioMetaBadge.textContent =
      readyAudio.length > 1
        ? `${readyAudio.length} टुकड़े जुड़े • 24 kHz`
        : 'Studio • 24 kHz';

    els.playerPanel.hidden = false;
    drawWaveform(0);
    els.shareAudioBtn.hidden = !canShareAudioFile();
    renderChunkQueue('✓ पूरा वॉइसओवर तैयार है!', false);

    els.playerPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    showToast('वॉइसओवर तैयार है! Play या Download करें');
  }

  async function runGeneration(resumeExisting = false) {
    hideError();
    stopPreviewAudio();

    const apiKey = VVVCache.getApiKey();
    if (!apiKey) {
      showError({
        kind: 'no_key',
        title: 'पहले API Key डालें',
        message: 'वॉइसओवर बनाने के लिए Settings (⚙️) में जाकर अपनी Google AI Studio API Key पेस्ट करें। वह सिर्फ़ आपके फ़ोन में सेव रहेगी।',
        raw: ''
      });
      return;
    }

    const rawText = (els.scriptInput.value || '').trim();
    if (!rawText) {
      showToast('पहले स्क्रिप्ट बॉक्स में टेक्स्ट लिखें');
      els.scriptInput.focus();
      return;
    }

    const stylePrompt = getActiveStylePrompt();
    const signature = `${rawText}||${state.selectedVoice}||${stylePrompt}||${state.settings.chunkSize}`;

    if (!resumeExisting || state.jobSignature !== signature || state.chunkJobs.length === 0) {
      const chunks = VVVChunker.chunkScript(rawText, state.settings.chunkSize);
      state.jobSignature = signature;
      state.chunkJobs = chunks.map((text, index) => ({
        index,
        text,
        status: 'pending',
        audio: null
      }));
    }

    const abortController = new AbortController();
    state.abortController = abortController;
    setGeneratingUI(true);

    const total = state.chunkJobs.length;
    const pacingSec = Number(state.settings.rpmDelaySec) || 0;
    let madeCallInRun = false;

    try {
      for (let i = 0; i < total; i++) {
        const job = state.chunkJobs[i];
        if (job.status === 'done' && job.audio) continue;

        // Free Tier 3 RPM pacing between consecutive requests
        if (madeCallInRun && pacingSec > 0) {
          await sleepWithCountdown(
            pacingSec,
            `Free Tier सेफ्टी: अगला टुकड़ा (${i + 1}/${total})`,
            abortController.signal
          );
        }

        job.status = 'active';
        renderChunkQueue(`टुकड़ा ${i + 1} / ${total} बन रहा है (${state.selectedVoice})...`, false);

        const result = await VVVApi.synthesize({
          apiKey,
          text: job.text,
          voice: state.selectedVoice,
          style: stylePrompt,
          signal: abortController.signal
        });

        madeCallInRun = true;
        VVVCache.incrementUsage(1);
        syncKeyAndUsageUI();

        job.audio = { wavBytes: result.wavBytes, mimeType: result.mimeType };
        job.status = 'done';
        renderChunkQueue(`टुकड़ा ${i + 1} / ${total} तैयार!`, false);
      }

      await finalizeStitchedAudio();
    } catch (err) {
      if (err?.name === 'AbortError') {
        const activeJob = state.chunkJobs.find((j) => j.status === 'active');
        if (activeJob) activeJob.status = 'pending';
        const doneCount = state.chunkJobs.filter((j) => j.status === 'done').length;
        renderChunkQueue(
          doneCount > 0
            ? `रोका गया। ${doneCount}/${total} टुकड़े सुरक्षित हैं — नीचे से जारी रखें।`
            : 'रोका गया।',
          doneCount < total && doneCount > 0
        );
        return;
      }

      const activeJob = state.chunkJobs.find((j) => j.status === 'active');
      if (activeJob) activeJob.status = 'error';

      const doneCount = state.chunkJobs.filter((j) => j.status === 'done').length;
      const vvvErr = err.vvvError || VVVApi.mapErrorToHindi(err.status || 0, err.message, false);

      if (doneCount > 0 && doneCount < total) {
        vvvErr.message += ` (अच्छी बात: बन चुके ${doneCount}/${total} टुकड़े सुरक्षित हैं — दोबारा "बचे हुए टुकड़े जारी रखें" दबाएँ।)`;
      }

      renderChunkQueue(
        doneCount > 0 ? `${doneCount}/${total} तैयार, बाकी रुका हुआ है।` : 'निर्माण रुक गया।',
        doneCount > 0 && doneCount < total
      );

      showError(vvvErr, () => runGeneration(doneCount > 0));
    } finally {
      state.abortController = null;
      setGeneratingUI(false);
    }
  }

  /* ───────────── Playback Controls ───────────── */
  function syncPlayButtons() {
    const playing = !els.audioPlayer.paused && !els.audioPlayer.ended;
    els.playIcon.hidden = playing;
    els.pauseIcon.hidden = !playing;
    els.playBtnLabel.textContent = playing ? 'Pause' : 'Play करें';
  }

  els.audioPlayer.addEventListener('play', () => {
    stopPreviewAudio();
    syncPlayButtons();
  });
  els.audioPlayer.addEventListener('pause', syncPlayButtons);
  els.audioPlayer.addEventListener('ended', () => {
    syncPlayButtons();
    drawWaveform(1);
  });

  els.audioPlayer.addEventListener('timeupdate', () => {
    const audio = els.audioPlayer;
    if (!audio.duration || !isFinite(audio.duration)) return;
    const progress = Math.min(1, audio.currentTime / audio.duration);
    const rate = state.speed || 1;
    els.currentTime.textContent = VVVChunker.formatDuration(audio.currentTime / rate);
    els.totalTime.textContent = VVVChunker.formatDuration(audio.duration / rate);
    drawWaveform(progress);
  });

  els.audioPlayer.addEventListener('loadedmetadata', () => {
    const rate = state.speed || 1;
    els.totalTime.textContent = VVVChunker.formatDuration(els.audioPlayer.duration / rate);
    applySpeed(state.speed, false);
  });

  els.waveformBox.addEventListener('click', (e) => {
    const audio = els.audioPlayer;
    if (!audio.duration || !isFinite(audio.duration)) return;
    const rect = els.waveformBox.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    audio.currentTime = (x / rect.width) * audio.duration;
  });

  els.playPauseBtn.addEventListener('click', () => {
    if (!state.masterBlobUrl) return;
    if (els.audioPlayer.paused) {
      els.audioPlayer.play().catch(() => {});
    } else {
      els.audioPlayer.pause();
    }
  });

  els.skipBackBtn.addEventListener('click', () => {
    const audio = els.audioPlayer;
    audio.currentTime = Math.max(0, audio.currentTime - 5 * (state.speed || 1));
  });

  els.skipFwdBtn.addEventListener('click', () => {
    const audio = els.audioPlayer;
    if (audio.duration) {
      audio.currentTime = Math.min(audio.duration, audio.currentTime + 5 * (state.speed || 1));
    }
  });

  /* ───────────── Export WAV / MP3 / Share ───────────── */
  function buildFileName(ext) {
    const voice = (state.masterFileMeta?.voice || state.selectedVoice || 'voice')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .toLowerCase();
    const style = (state.masterFileMeta?.style || state.selectedStyle || 'style').toLowerCase();
    const d = new Date();
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}_${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
    return `visual-vibez-voice_${voice}_${style}_${stamp}.${ext}`;
  }

  async function buildExportBlob(format) {
    if (!state.masterPcm) throw new Error('No audio generated');

    // Give UI a paint tick before CPU-bound WSOLA/MP3 encoding on mobile
    await new Promise((r) => setTimeout(r, 30));

    let pcm = state.masterPcm;
    if (Math.abs(state.speed - 1.0) >= 0.02) {
      els.exportStatus.textContent = `${state.speed.toFixed(2)}× स्पीड लागू हो रही है (original pitch)...`;
      els.exportStatus.hidden = false;
      await new Promise((r) => setTimeout(r, 20));
      pcm = VVVAudio.timeStretchWSOLA(pcm, state.masterSampleRate, state.speed);
    }

    if (format === 'mp3') {
      els.exportStatus.textContent = 'MP3 फ़ाइल बन रही है (128 kbps)...';
      els.exportStatus.hidden = false;
      await new Promise((r) => setTimeout(r, 20));
      return {
        blob: VVVAudio.encodeMp3(pcm, state.masterSampleRate, 128),
        filename: buildFileName('mp3')
      };
    }

    return {
      blob: VVVAudio.encodeWav(pcm, state.masterSampleRate),
      filename: buildFileName('wav')
    };
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function handleDownload(format) {
    if (!state.masterPcm) return;
    els.downloadMp3Btn.disabled = true;
    els.downloadWavBtn.disabled = true;
    try {
      const { blob, filename } = await buildExportBlob(format);
      triggerDownload(blob, filename);
      showToast(`${format.toUpperCase()} डाउनलोड शुरू हो गया`);
    } catch {
      showToast(`${format.toUpperCase()} बनाने में दिक्कत आई, WAV कोशिश करें`);
    } finally {
      els.downloadMp3Btn.disabled = false;
      els.downloadWavBtn.disabled = false;
      els.exportStatus.hidden = true;
    }
  }

  function canShareAudioFile() {
    try {
      if (!navigator.canShare || !navigator.share) return false;
      const test = new File(['x'], 'test.mp3', { type: 'audio/mpeg' });
      return navigator.canShare({ files: [test] });
    } catch {
      return false;
    }
  }

  async function handleShare() {
    if (!state.masterPcm) return;
    els.shareAudioBtn.disabled = true;
    try {
      const { blob, filename } = await buildExportBlob('mp3');
      const file = new File([blob], filename, { type: 'audio/mpeg' });
      await navigator.share({
        title: 'Visual Vibez Voice',
        text: 'Visual Vibez Voiceover Audio',
        files: [file]
      });
    } catch (err) {
      if (err?.name !== 'AbortError') {
        showToast('Share सपोर्ट नहीं हुआ — MP3 डाउनलोड करें');
      }
    } finally {
      els.shareAudioBtn.disabled = false;
      els.exportStatus.hidden = true;
    }
  }

  /* ───────────── Settings Sheet ───────────── */
  function openSettings() {
    els.apiKeyInput.value = VVVCache.getApiKey();
    els.apiKeyInput.type = 'password';
    els.toggleKeyVisBtn.textContent = 'Show';
    els.chunkSizeSelect.value = String(state.settings.chunkSize);
    els.rpmDelaySelect.value = String(state.settings.rpmDelaySec);
    els.chunkGapSelect.value = String(state.settings.chunkGapMs);
    els.keyTestStatus.hidden = true;
    els.voicesLoadStatus.hidden = true;
    syncKeyAndUsageUI();
    els.settingsBackdrop.hidden = false;
  }

  function closeSettings() {
    els.settingsBackdrop.hidden = true;
  }

  function saveSettingControls() {
    state.settings = VVVCache.saveSettings({
      chunkSize: Number(els.chunkSizeSelect.value) || 3000,
      rpmDelaySec: Number(els.rpmDelaySelect.value),
      chunkGapMs: Number(els.chunkGapSelect.value),
      customStyle: els.customStyleInput.value
    });
    updateScriptStats();
  }

  /* ───────────── Event Bindings ───────────── */
  els.openSettingsBtn.addEventListener('click', openSettings);
  els.usagePill.addEventListener('click', openSettings);
  els.stripOpenSettings.addEventListener('click', openSettings);
  els.closeSettingsBtn.addEventListener('click', closeSettings);
  els.settingsBackdrop.addEventListener('click', (e) => {
    if (e.target === els.settingsBackdrop) closeSettings();
  });

  els.toggleKeyVisBtn.addEventListener('click', () => {
    const isHidden = els.apiKeyInput.type === 'password';
    els.apiKeyInput.type = isHidden ? 'text' : 'password';
    els.toggleKeyVisBtn.textContent = isHidden ? 'Hide' : 'Show';
  });

  els.saveKeyBtn.addEventListener('click', () => {
    const val = (els.apiKeyInput.value || '').trim();
    if (!val) {
      els.keyTestStatus.textContent = 'कृपया पहले API Key पेस्ट करें।';
      els.keyTestStatus.className = 'key-test-status err';
      els.keyTestStatus.hidden = false;
      return;
    }
    VVVCache.setApiKey(val);
    syncKeyAndUsageUI();
    els.keyTestStatus.textContent = '✓ API Key फ़ोन में सेव हो गई!';
    els.keyTestStatus.className = 'key-test-status ok';
    els.keyTestStatus.hidden = false;
    showToast('API Key सेव हो गई');
    hideError();
  });

  els.testKeyBtn.addEventListener('click', async () => {
    const val = (els.apiKeyInput.value || '').trim() || VVVCache.getApiKey();
    if (!val) {
      els.keyTestStatus.textContent = 'पहले API Key पेस्ट करें।';
      els.keyTestStatus.className = 'key-test-status err';
      els.keyTestStatus.hidden = false;
      return;
    }
    els.testKeyBtn.disabled = true;
    els.keyTestStatus.textContent = 'Key चेक हो रही है (0 TTS quota)...';
    els.keyTestStatus.className = 'key-test-status';
    els.keyTestStatus.hidden = false;
    try {
      await VVVApi.fetchVoices({ apiKey: val, pageSize: 1, type: 'prebuilt' });
      VVVCache.setApiKey(val);
      syncKeyAndUsageUI();
      els.keyTestStatus.textContent = '✓ Key बिल्कुल सही है और सेव हो गई!';
      els.keyTestStatus.className = 'key-test-status ok';
    } catch (err) {
      els.keyTestStatus.textContent = `⚠ ${err.vvvError?.title || 'Key अमान्य है'}`;
      els.keyTestStatus.className = 'key-test-status err';
    } finally {
      els.testKeyBtn.disabled = false;
    }
  });

  els.clearKeyBtn.addEventListener('click', () => {
    VVVCache.setApiKey('');
    els.apiKeyInput.value = '';
    syncKeyAndUsageUI();
    els.keyTestStatus.textContent = 'API Key फ़ोन से हटा दी गई।';
    els.keyTestStatus.className = 'key-test-status';
    els.keyTestStatus.hidden = false;
  });

  els.chunkSizeSelect.addEventListener('change', saveSettingControls);
  els.rpmDelaySelect.addEventListener('change', saveSettingControls);
  els.chunkGapSelect.addEventListener('change', saveSettingControls);
  els.customStyleInput.addEventListener('input', saveSettingControls);

  els.loadVoicesBtn.addEventListener('click', async () => {
    const apiKey = (els.apiKeyInput.value || '').trim() || VVVCache.getApiKey();
    if (!apiKey) {
      els.voicesLoadStatus.textContent = 'पहले ऊपर API Key सेव करें।';
      els.voicesLoadStatus.className = 'key-test-status err';
      els.voicesLoadStatus.hidden = false;
      return;
    }
    els.loadVoicesBtn.disabled = true;
    els.voicesLoadStatus.textContent = 'AI Studio Voices लोड हो रही हैं...';
    els.voicesLoadStatus.className = 'key-test-status';
    els.voicesLoadStatus.hidden = false;
    try {
      const list = await VVVApi.fetchVoices({
        apiKey,
        search: els.voiceSearchInput.value || '',
        pageSize: 50
      });
      state.extendedVoices = list;
      VVVCache.saveExtendedVoices(list);
      renderVoicesDropdown();
      els.voicesLoadStatus.textContent = `✓ ${list.length} आवाज़ें Dropdown में जुड़ गईं!`;
      els.voicesLoadStatus.className = 'key-test-status ok';
    } catch (err) {
      els.voicesLoadStatus.textContent = `⚠ ${err.vvvError?.title || 'Voices लोड नहीं हुईं'}`;
      els.voicesLoadStatus.className = 'key-test-status err';
    } finally {
      els.loadVoicesBtn.disabled = false;
    }
  });

  els.resetUsageBtn.addEventListener('click', () => {
    VVVCache.resetUsageCounter();
    syncKeyAndUsageUI();
    showToast('काउंटर रीसेट हो गया');
  });

  els.clearCacheBtn.addEventListener('click', async () => {
    await VVVCache.clearAllPreviews();
    await refreshPreviewCacheState();
    showToast('Voice previews कैश साफ़ हो गया');
  });

  // Error actions
  els.errorCloseBtn.addEventListener('click', hideError);
  els.errorSettingsBtn.addEventListener('click', openSettings);
  els.errorRetryBtn.addEventListener('click', () => {
    const fn = state.retryAction;
    hideError();
    if (typeof fn === 'function') fn();
  });

  // Script controls
  els.scriptInput.addEventListener('input', updateScriptStats);

  els.sampleHiBtn.addEventListener('click', () => {
    els.scriptInput.value = window.VVV_SAMPLE_SCRIPTS.hi;
    updateScriptStats();
    showToast('हिंदी सैंपल स्क्रिप्ट जुड़ गई');
  });

  els.sampleGuBtn.addEventListener('click', () => {
    els.scriptInput.value = window.VVV_SAMPLE_SCRIPTS.gu;
    updateScriptStats();
    showToast('ગુજરાતી સેમ્પલ સ્ક્રિપ્ટ ઉમેરાઈ');
  });

  els.pasteBtn.addEventListener('click', async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        els.scriptInput.value = clip;
        updateScriptStats();
        showToast('क्लिपबोर्ड से पेस्ट हो गया');
      } else {
        showToast('क्लिपबोर्ड खाली है');
      }
    } catch {
      showToast('स्क्रिप्ट बॉक्स में टैप करके Paste दबाएँ');
      els.scriptInput.focus();
    }
  });

  els.clearBtn.addEventListener('click', () => {
    els.scriptInput.value = '';
    updateScriptStats();
    els.scriptInput.focus();
  });

  document.querySelectorAll('.tag-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tag = btn.dataset.tag;
      const ta = els.scriptInput;
      const start = ta.selectionStart ?? ta.value.length;
      const end = ta.selectionEnd ?? ta.value.length;
      const before = ta.value.slice(0, start);
      const after = ta.value.slice(end);
      const padLeft = before && !before.endsWith(' ') ? ' ' : '';
      const padRight = after && !after.startsWith(' ') ? ' ' : '';
      ta.value = `${before}${padLeft}${tag}${padRight}${after}`;
      const cursor = before.length + padLeft.length + tag.length + padRight.length;
      ta.focus();
      ta.setSelectionRange(cursor, cursor);
      updateScriptStats();
    });
  });

  // Voice & Preview
  els.voiceSelect.addEventListener('change', () => {
    state.selectedVoice = els.voiceSelect.value;
    VVVCache.set(VVVCache.KEYS.voice, state.selectedVoice);
    updateVoiceNote();
    updatePreviewBadge();
    stopPreviewAudio();
  });

  els.previewVoiceBtn.addEventListener('click', handlePreviewVoice);

  function setPreviewLang(lang) {
    state.previewLang = lang;
    VVVCache.set(VVVCache.KEYS.previewLang, lang);
    els.plangHi.classList.toggle('active', lang === 'hi');
    els.plangGu.classList.toggle('active', lang === 'gu');
    updatePreviewBadge();
  }

  els.plangHi.addEventListener('click', () => setPreviewLang('hi'));
  els.plangGu.addEventListener('click', () => setPreviewLang('gu'));

  // Speed
  els.speedSlider.addEventListener('input', () => applySpeed(els.speedSlider.value));
  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => applySpeed(btn.dataset.speed));
  });

  // Generate / Stop / Resume
  els.generateBtn.addEventListener('click', () => {
    if (state.isGenerating && state.abortController) {
      state.abortController.abort();
      return;
    }
    runGeneration(false);
  });

  els.resumeChunksBtn.addEventListener('click', () => runGeneration(true));

  // Download & Share
  els.downloadMp3Btn.addEventListener('click', () => handleDownload('mp3'));
  els.downloadWavBtn.addEventListener('click', () => handleDownload('wav'));
  els.shareAudioBtn.addEventListener('click', handleShare);

  // Resize waveform crisply
  window.addEventListener('resize', () => {
    if (state.masterPcm) {
      const progress = els.audioPlayer.duration ? els.audioPlayer.currentTime / els.audioPlayer.duration : 0;
      drawWaveform(progress);
    }
  });

  // PWA Install Prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredPrompt = e;
    els.installStrip.hidden = false;
  });

  els.installPwaBtn.addEventListener('click', async () => {
    if (!state.deferredPrompt) return;
    state.deferredPrompt.prompt();
    try {
      await state.deferredPrompt.userChoice;
    } catch {
      // ignore
    }
    state.deferredPrompt = null;
    els.installStrip.hidden = true;
  });

  window.addEventListener('appinstalled', () => {
    els.installStrip.hidden = true;
    showToast('Visual Vibez Voice इंस्टॉल हो गया!');
  });

  // Service Worker registration
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  /* ───────────── Boot ───────────── */
  function init() {
    els.scriptInput.value = VVVCache.get(VVVCache.KEYS.draft, '');
    els.customStyleInput.value = state.settings.customStyle || '';
    renderVoicesDropdown();
    renderStyleGrid();
    setPreviewLang(state.previewLang === 'gu' ? 'gu' : 'hi');
    applySpeed(state.speed, false);
    syncKeyAndUsageUI();
    updateScriptStats();
    refreshPreviewCacheState();
  }

  init();
})();
