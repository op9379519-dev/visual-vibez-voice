# Visual Vibez Voice

Mobile-first **Hindi और Gujarati Voiceover Studio** (PWA — HTML/CSS/JS) powered strictly by **Google AI Studio Gemini API (`gemini-3.8-flash-tts`)**.

## Features

- **Verified `gemini-3.8-flash-tts` API (`v1beta/interactions`)**: Style निर्देश `speech_metadata.style` में भेजे जाते हैं, इसलिए AI स्क्रिप्ट को शब्द-ब-शब्द (verbatim) पढ़ता है — निर्देश बोलकर नहीं सुनाता।
- **Phone-Only API Key**: कोई भी API key कोड में नहीं है। Settings (`⚙️`) में डालें — सिर्फ़ आपके फ़ोन के `localStorage` में सेव होती है।
- **Hindi & Gujarati Ready**: Script box, language auto-detect, character/word count, estimated duration, और sample scripts.
- **30 Official Voices + Preview Cache**: सभी 30 prebuilt Gemini voices dropdown में। हर voice का preview पहली बार 1 API call में बनता है और **IndexedDB** में सेव हो जाता है — दोबारा सुनने पर `0 API call`.
- **Extended / Custom AI Studio Voices**: Settings से `GET /v1beta/voices` द्वारा अपनी custom voices भी लोड कर सकते हैं।
- **4 Big Style Buttons**: `Funny Friend`, `Punchy Reel`, `Calm Story`, और `News` (+ optional custom style prompt)।
- **Speed Control (`0.70×`–`1.60×`)**: Play और Download (WAV/MP3) दोनों में original pitch बनाए रखकर (WSOLA time-stretch) लागू होती है — बिना दोबारा API call किए!
- **Offline WAV + MP3 Download**: Bundled `lame.min.js` से 128 kbps MP3 और studio 24 kHz WAV export + mobile Share support.
- **Smart Long-Script Chunking & Stitching**: लंबी हिंदी/गुजराती स्क्रिप्ट को `।`, `?`, `!`, `.`, पैराग्राफ की सीमा पर तोड़कर, Free Tier RPM pacing (21s) के साथ sequentially बनाता है और हल्के fade + silence gap के साथ एक फाइल में जोड़ देता है।
- **Clear Hindi Quota Messages**: Free Tier limit (`3 RPM / 10K TPM / 10 RPD`), invalid key, verification (403), या network error होने पर साफ़ हिंदी संदेश।
- **Installable Dark PWA**: Matte obsidian dark design, बड़े thumb-friendly buttons, और offline app shell.

## Free Google AI Studio API Key कैसे लें?

1. [Google AI Studio API Keys](https://aistudio.google.com/apikey) खोलें और अपने Google अकाउंट से लॉग-इन करें।
2. **Create API key** दबाएँ और key कॉपी करें।
3. **Visual Vibez Voice** ऐप में ऊपर **⚙️ Settings** दबाएँ।
4. Key पेस्ट करें → **Test Key** दबाएँ → **Key सेव करें**।

## फ़ोन पर App की तरह Install कैसे करें?

- **Android (Chrome):** ऐप लिंक खोलें → ऊपर **⋮** मेन्यू दबाएँ → **Add to Home screen / Install app**
- **iPhone (Safari):** ऐप लिंक खोलें → नीचे **Share (↑)** बटन दबाएँ → **Add to Home Screen**

## GitHub Pages पर Free Hosting के Steps

1. यह पूरा फोल्डर एक **Public GitHub repository** (`visual-vibez-voice`) की `main` branch में रखें (`.nojekyll` सहित)।
2. GitHub repo → **Settings** → बाईं तरफ़ **Pages** खोलें।
3. **Build and deployment → Source**: `Deploy from a branch` चुनें।
4. **Branch**: `main`, folder: `/ (root)` चुनकर **Save** दबाएँ।
5. 1–2 मिनट में आपका फ्री HTTPS लिंक तैयार हो जाएगा:
   `https://<username>.github.io/visual-vibez-voice/`

## Free Tier Limits (Google AI Studio — `gemini-3.8-flash-tts`)

- लगभग **3 RPM** (requests/minute), **10,000 TPM**, और **10 RPD** (requests/day)
- Daily quota भारतीय समय अनुसार **दोपहर ~12:30–1:30 बजे (Midnight Pacific Time)** रीसेट होता है।
- इसी वजह से default chunk size `3,000` अक्षर रखा गया है ताकि सामान्य Reels/Shorts सिर्फ़ **1 API call** में बन जाएँ।

## Tech Stack

Pure HTML, CSS, JavaScript (no build step), Web Audio / WSOLA PCM processing, IndexedDB preview cache, bundled `lamejs` MP3 encoder, Service Worker PWA.
