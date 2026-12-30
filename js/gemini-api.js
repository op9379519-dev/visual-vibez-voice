/**
 * Official Google AI Studio Gemini API client for gemini-3.8-flash-tts.
 * Verified against official docs:
 *   Endpoint: POST https://generativelanguage.googleapis.com/v1beta/interactions
 *   Header:   x-goog-api-key: <user's key from Settings>
 *   Body:     speech_metadata.style in annotations (keeps text strictly verbatim),
 *             store: false, response_format.type = "audio", mime_type = "audio/wav",
 *             generation_config.speech_config = [{ voice }]
 *   Response: steps[].content[].data (base64 WAV, 24 kHz mono 16-bit signed LE PCM)
 */

window.VVVApi = (function () {
  const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
  const MODEL = window.VVV_MODEL || 'gemini-3.8-flash-tts';

  function base64ToUint8Array(b64) {
    const clean = b64.replace(/\s+/g, '');
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function extractAudioFromInteraction(json) {
    const steps = Array.isArray(json?.steps) ? json.steps : [];
    let lastAudio = null;

    for (const step of steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const item of step.content) {
          if (item?.type === 'audio' && item.data) {
            lastAudio = item;
          }
        }
      }
    }

    // Defensive fallback in case API returns top-level output_audio or outputs[]
    if (!lastAudio && json?.output_audio?.data) {
      lastAudio = json.output_audio;
    }
    if (!lastAudio && Array.isArray(json?.outputs)) {
      for (const out of json.outputs) {
        if (out?.type === 'audio' && out.data) {
          lastAudio = out;
        }
      }
    }

    if (!lastAudio?.data) {
      return null;
    }

    return {
      bytes: base64ToUint8Array(lastAudio.data),
      mimeType: lastAudio.mime_type || lastAudio.mimeType || 'audio/wav'
    };
  }

  function mapErrorToHindi(status, rawBody, isOffline) {
    if (isOffline) {
      return {
        kind: 'network',
        title: 'इंटरनेट कनेक्शन नहीं है',
        message: 'अभी इंटरनेट बंद है या Google AI Studio से संपर्क नहीं हो पाया। अपना Wi‑Fi / मोबाइल डेटा चेक करें और दोबारा कोशिश करें।',
        raw: ''
      };
    }

    let detail = '';
    try {
      const parsed = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody;
      detail =
        parsed?.error?.message ||
        parsed?.message ||
        (typeof parsed?.error === 'string' ? parsed.error : '') ||
        '';
      if (Array.isArray(parsed?.error?.details)) {
        detail += ' ' + JSON.stringify(parsed.error.details);
      }
    } catch {
      detail = String(rawBody || '');
    }

    const lower = detail.toLowerCase();

    // HTTP 429 or quota exhaustion
    if (
      status === 429 ||
      lower.includes('resource_exhausted') ||
      lower.includes('quota') ||
      lower.includes('rate limit') ||
      lower.includes('rate_limit') ||
      lower.includes('too many requests')
    ) {
      const isDaily =
        lower.includes('per day') ||
        lower.includes('perday') ||
        lower.includes('rpd') ||
        lower.includes('daily') ||
        lower.includes('free_tier_requests');

      const isToken =
        lower.includes('per minute') && lower.includes('token') ||
        lower.includes('tpm') ||
        lower.includes('input token');

      const isMinute =
        !isDaily &&
        !isToken &&
        (lower.includes('per minute') ||
          lower.includes('perminute') ||
          lower.includes('rpm') ||
          lower.includes('wait') ||
          lower.includes('minute'));

      if (isDaily) {
        return {
          kind: 'quota_daily',
          title: 'आज की फ्री लिमिट पूरी हो गई है!',
          message:
            'Google AI Studio की आज की Free Tier डेली लिमिट (आमतौर पर 10 बार/दिन) खत्म हो गई है। यह लिमिट भारतीय समय अनुसार दोपहर ~12:30–1:30 बजे (Midnight Pacific Time) पर अपने-आप रीसेट होती है। तब तक रुकें, या Settings में दूसरी API Key / Paid Tier Key लगाएँ।',
          raw: detail.slice(0, 260)
        };
      }

      if (isToken) {
        return {
          kind: 'quota_tpm',
          title: '1 मिनट की टेक्स्ट/ऑडियो लिमिट पूरी हुई',
          message:
            'एक साथ बहुत बड़ी स्क्रिप्ट भेजी गई, इसलिए Free Tier की 1-मिनट टोकन लिमिट (TPM) पार हो गई। Settings में जाकर "टुकड़े का साइज़ (Chunk Size)" 1,500 अक्षर करें और 60 सेकंड रुककर दोबारा चलाएँ।',
          raw: detail.slice(0, 260)
        };
      }

      if (isMinute) {
        return {
          kind: 'quota_rpm',
          title: 'थोड़ी देर रुकें — 1 मिनट की लिमिट पूरी हुई',
          message:
            'Free Tier पर 1 मिनट में लगभग 3 बार ही आवाज़ बनाई जा सकती है। कृपया 30 से 60 सेकंड रुककर फिर से कोशिश करें।',
          raw: detail.slice(0, 260)
        };
      }

      return {
        kind: 'quota_daily',
        title: 'फ्री लिमिट खत्म हो गई है (Quota Exceeded)',
        message:
          'Google AI Studio ने लिमिट पूरी होने के कारण अनुरोध रोक दिया है। अगर आज बहुत बार वॉइसओवर बनाया है तो कल दोपहर ~12:30–1:30 बजे (IST) तक रुकें, वरना 1 मिनट इंतज़ार करके फिर प्रयास करें या Settings में दूसरी API Key डालें।',
        raw: detail.slice(0, 260)
      };
    }

    // Invalid API key / bad request
    if (status === 400) {
      if (lower.includes('api key') || lower.includes('api_key') || lower.includes('key not valid')) {
        return {
          kind: 'auth',
          title: 'API Key सही नहीं है',
          message: 'Google AI Studio की API Key गलत या अधूरी लग रही है। ऊपर Settings (⚙️) खोलकर सही key दोबारा पेस्ट करें और "Test Key" दबाएँ।',
          raw: detail.slice(0, 260)
        };
      }
      return {
        kind: 'bad_request',
        title: 'अनुरोध स्वीकार नहीं हुआ (Error 400)',
        message: 'स्क्रिप्ट या चुनी हुई वॉइस/सेटिंग में कोई दिक्कत आई। टेक्स्ट को थोड़ा छोटा करके या दूसरी आवाज़ चुनकर दोबारा कोशिश करें।',
        raw: detail.slice(0, 260)
      };
    }

    // Forbidden / account verification / restricted key
    if (status === 403) {
      return {
        kind: 'forbidden',
        title: 'अनुमति नहीं मिली (Error 403)',
        message: 'यह API Key gemini-3.8-flash-tts के लिए अनुमत नहीं है, या आपका Google AI Studio अकाउंट वेरिफाई नहीं है। AI Studio में aistudio.google.com/verify-account पर वेरिफिकेशन चेक करें और API Key restriction देखें।',
        raw: detail.slice(0, 260)
      };
    }

    // Model not found
    if (status === 404) {
      return {
        kind: 'not_found',
        title: 'मॉडल नहीं मिला (Error 404)',
        message: 'gemini-3.8-flash-tts मॉडल इस API Key/क्षेत्र के लिए अभी उपलब्ध नहीं दिख रहा। कृपया Google AI Studio में अपनी API Key और v1beta सपोर्ट चेक करें।',
        raw: detail.slice(0, 260)
      };
    }

    // Server busy / timeout
    if (status >= 500) {
      return {
        kind: 'server',
        title: 'Google सर्वर अभी व्यस्त है',
        message: 'Google AI Studio की तरफ़ से अस्थायी दिक्कत आई है। कृपया कुछ सेकंड रुककर दोबारा कोशिश करें — आपके बन चुके टुकड़े सुरक्षित हैं।',
        raw: detail.slice(0, 260)
      };
    }

    return {
      kind: 'unknown',
      title: `कनेक्शन त्रुटि (Error ${status || '?'})`,
      message: 'आवाज़ बनाने में दिक्कत आई। इंटरनेट और API Key जांचकर दोबारा कोशिश करें।',
      raw: detail.slice(0, 260)
    };
  }

  /**
   * Generate single audio clip via POST /v1beta/interactions.
   * Returns { wavBytes: Uint8Array, mimeType: string, usage?: object }.
   */
  async function synthesize({ apiKey, text, voice, style, signal }) {
    const cleanKey = (apiKey || '').trim();
    if (!cleanKey) {
      const err = new Error('NO_API_KEY');
      err.vvvError = {
        kind: 'no_key',
        title: 'पहले API Key डालें',
        message: 'आवाज़ बनाने के लिए Settings (⚙️) में जाकर अपनी Google AI Studio API Key पेस्ट करें। वह सिर्फ़ आपके फ़ोन में सेव रहेगी।',
        raw: ''
      };
      throw err;
    }

    const annotations = [];
    if (style && style.trim()) {
      annotations.push({
        type: 'speech_metadata',
        style: style.trim()
      });
    }

    const contentBlock = {
      type: 'text',
      text: text
    };
    if (annotations.length > 0) {
      contentBlock.annotations = annotations;
    }

    const payload = {
      model: MODEL,
      store: false,
      input: [
        {
          type: 'user_input',
          content: [contentBlock]
        }
      ],
      response_format: {
        type: 'audio',
        mime_type: 'audio/wav'
      },
      generation_config: {
        speech_config: [
          { voice: voice || 'Puck' }
        ]
      }
    };

    let response;
    try {
      response = await fetch(`${BASE_URL}/interactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': cleanKey
        },
        body: JSON.stringify(payload),
        signal
      });
    } catch (networkErr) {
      if (networkErr?.name === 'AbortError') {
        throw networkErr;
      }
      const err = new Error(networkErr?.message || 'Network Error');
      err.vvvError = mapErrorToHindi(0, '', true);
      throw err;
    }

    if (!response.ok) {
      const rawText = await response.text().catch(() => '');
      const err = new Error(`HTTP ${response.status}`);
      err.status = response.status;
      err.vvvError = mapErrorToHindi(response.status, rawText, false);
      throw err;
    }

    const json = await response.json();
    const audio = extractAudioFromInteraction(json);
    if (!audio) {
      const err = new Error('NO_AUDIO_IN_RESPONSE');
      err.vvvError = {
        kind: 'empty_audio',
        title: 'ऑडियो प्राप्त नहीं हुआ',
        message: 'API से जवाब तो आया लेकिन उसमें ऑडियो नहीं मिला। हो सकता है स्क्रिप्ट में कोई ब्लॉक होने वाला शब्द हो या सिर्फ़ टैग्स हों। टेक्स्ट जांचकर फिर कोशिश करें।',
        raw: JSON.stringify(json).slice(0, 260)
      };
      throw err;
    }

    return {
      wavBytes: audio.bytes,
      mimeType: audio.mimeType,
      usage: json.usage || null
    };
  }

  /**
   * List voices from Google AI Studio Voices API (GET /v1beta/voices).
   * Used both for zero-TTS-quota API Key validation and loading custom/extended voices.
   */
  async function fetchVoices({ apiKey, search = '', pageSize = 50, type = '' }) {
    const cleanKey = (apiKey || '').trim();
    if (!cleanKey) {
      const err = new Error('NO_API_KEY');
      err.vvvError = mapErrorToHindi(400, JSON.stringify({ error: { message: 'API key missing' } }), false);
      throw err;
    }

    const params = new URLSearchParams();
    if (pageSize) params.set('page_size', String(pageSize));
    if (type) params.set('type', type);
    if (search.trim()) params.set('search', search.trim());

    let response;
    try {
      response = await fetch(`${BASE_URL}/voices?${params.toString()}`, {
        method: 'GET',
        headers: {
          'x-goog-api-key': cleanKey
        }
      });
    } catch (networkErr) {
      const err = new Error(networkErr?.message || 'Network Error');
      err.vvvError = mapErrorToHindi(0, '', true);
      throw err;
    }

    if (!response.ok) {
      const rawText = await response.text().catch(() => '');
      const err = new Error(`HTTP ${response.status}`);
      err.status = response.status;
      err.vvvError = mapErrorToHindi(response.status, rawText, false);
      throw err;
    }

    const json = await response.json();
    const list = Array.isArray(json.voices) ? json.voices : [];
    return list.map((v) => ({
      id: v.id || v.name || '',
      name: v.display_name || v.id || 'Voice',
      trait: v.persona || v.context || v.accent || (v.type === 'prebuilt' ? 'Library' : 'Custom'),
      group: v.type === 'prebuilt' ? 'Extended Voice Library' : 'My AI Studio Voices',
      note: [v.language_code, v.gender, v.pitch, v.accent].filter(Boolean).join(' • ') || v.description || ''
    })).filter((v) => v.id);
  }

  return {
    MODEL,
    BASE_URL,
    synthesize,
    fetchVoices,
    mapErrorToHindi
  };
})();
