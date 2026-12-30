/**
 * Script analyzer & Devanagari/Gujarati/English safe chunk splitter.
 * Splits long scripts at paragraph, danda (।/॥), sentence, or word boundaries
 * without cutting mid-word or breaking Indic matras / combining characters.
 */

window.VVVChunker = (function () {
  function detectScript(text) {
    const devanagari = (text.match(/[\u0900-\u097F]/g) || []).length;
    const gujarati = (text.match(/[\u0A80-\u0AFF]/g) || []).length;
    const latin = (text.match(/[A-Za-z]/g) || []).length;
    const total = devanagari + gujarati + latin;

    if (total === 0) return { code: 'hi', label: 'Hindi / Gujarati' };
    if (gujarati > devanagari * 1.15 && gujarati >= latin * 0.4) {
      return { code: 'gu', label: 'Gujarati' };
    }
    if (devanagari > gujarati * 1.15 && devanagari >= latin * 0.4) {
      return { code: 'hi', label: 'Hindi' };
    }
    if (devanagari > 0 && gujarati > 0) {
      return { code: 'hi', label: 'Hindi + Gujarati' };
    }
    if (devanagari > 0) return { code: 'hi', label: 'Hindi + English' };
    if (gujarati > 0) return { code: 'gu', label: 'Gujarati + English' };
    return { code: 'en', label: 'English' };
  }

  function countWords(text) {
    const cleaned = text.replace(/<[^>]+>/g, ' ').trim();
    if (!cleaned) return 0;
    return cleaned.split(/\s+/).filter(Boolean).length;
  }

  /**
   * Estimate spoken duration in seconds (at 1.0x speed).
   * Hindi/Gujarati narration averages ~135–145 words/min (~2.25 words/sec)
   * or ~13 chars/sec (excluding vocal tags).
   */
  function estimateDurationSeconds(text) {
    const cleaned = text.replace(/<[^>]+>/g, '').trim();
    if (!cleaned) return 0;
    const words = countWords(cleaned);
    const charEst = cleaned.length / 13.5;
    const wordEst = words / 2.25;
    return Math.max(1, Math.round((charEst + wordEst) / 2));
  }

  /**
   * Split text into natural sentence/phrase segments keeping punctuation attached.
   */
  function splitIntoSentences(text) {
    const parts = [];
    // Split on sentence terminators including Devanagari danda (।), double danda (॥), ?, !, .
    const regex = /([^।॥?!.\n]+[।॥?!.]*|\n+)/g;
    let match;
    while ((match = regex.exec(text)) !== null) {
      const seg = match[0];
      if (seg.trim().length > 0) {
        parts.push(seg.trim());
      } else if (seg.includes('\n\n') && parts.length > 0) {
        parts[parts.length - 1] += '\n';
      }
    }
    return parts;
  }

  /**
   * Split an oversized single sentence cleanly on commas/spaces/graphemes.
   */
  function splitOversizedSegment(seg, maxChars) {
    const out = [];
    let remaining = seg.trim();

    while (remaining.length > maxChars) {
      // Try comma / semicolon / dash near end of window
      const slice = remaining.slice(0, maxChars);
      let cut = -1;
      for (const sep of ['।', '॥', ';', ',', '—', '-', ' ']) {
        const idx = slice.lastIndexOf(sep);
        if (idx >= Math.floor(maxChars * 0.45)) {
          cut = idx + (sep === ' ' ? 0 : sep.length);
          break;
        }
      }

      if (cut <= 0) {
        // Fallback: safe grapheme cut via Intl.Segmenter if available
        if (typeof Intl !== 'undefined' && Intl.Segmenter) {
          const segs = Array.from(
            new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(slice)
          );
          let built = '';
          for (const g of segs) {
            if (built.length + g.segment.length > maxChars) break;
            built += g.segment;
          }
          cut = built.length || maxChars;
        } else {
          cut = maxChars;
        }
      }

      // Avoid splitting inside an inline angle-bracket tag like <short pause>
      const lastOpen = remaining.slice(0, cut).lastIndexOf('<');
      const lastClose = remaining.slice(0, cut).lastIndexOf('>');
      if (lastOpen > lastClose && lastOpen > 0) {
        cut = lastOpen;
      }

      const piece = remaining.slice(0, cut).trim();
      if (piece) out.push(piece);
      remaining = remaining.slice(cut).trim();
    }

    if (remaining) out.push(remaining);
    return out;
  }

  /**
   * Split full script into chunks <= maxChars (default 3000 chars to protect 10 RPD free quota).
   */
  function chunkScript(rawText, maxChars = 3000) {
    const text = (rawText || '').replace(/\r\n/g, '\n').trim();
    if (!text) return [];
    const safeMax = Math.max(400, Math.min(6000, Number(maxChars) || 3000));

    if (text.length <= safeMax) {
      return [text];
    }

    const paragraphs = text
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    const chunks = [];
    let current = '';

    const pushCurrent = () => {
      if (current.trim()) {
        chunks.push(current.trim());
        current = '';
      }
    };

    for (const para of paragraphs) {
      if (current && current.length + para.length + 2 <= safeMax) {
        current += '\n\n' + para;
        continue;
      }

      if (para.length <= safeMax) {
        pushCurrent();
        current = para;
        continue;
      }

      // Paragraph itself exceeds safeMax — break by sentence
      const sentences = splitIntoSentences(para);
      for (const sentence of sentences) {
        if (sentence.length > safeMax) {
          pushCurrent();
          const subPieces = splitOversizedSegment(sentence, safeMax);
          for (const sub of subPieces) {
            chunks.push(sub);
          }
          continue;
        }

        if (current && current.length + sentence.length + 1 > safeMax) {
          pushCurrent();
          current = sentence;
        } else {
          current = current ? current + ' ' + sentence : sentence;
        }
      }
    }

    pushCurrent();
    return chunks;
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  return {
    detectScript,
    countWords,
    estimateDurationSeconds,
    chunkScript,
    formatDuration
  };
})();
