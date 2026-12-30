/**
 * Client-side Audio Engine for Visual Vibez Voice.
 * - Parses real RIFF/WAVE subchunks (handles LIST/fact/INFO headers, never blindly slices 44 bytes)
 * - Falls back cleanly if raw linear PCM (audio/l16) is returned
 * - Stitches multi-chunk audio seamlessly with short edge fades & natural silence gap
 * - Pitch-preserving WSOLA time-stretching so downloaded WAV/MP3 matches chosen speed (0.7x - 1.6x)
 * - Encodes WAV (16-bit mono PCM) and MP3 (128 kbps mono via bundled offline lame.min.js)
 * - Extracts normalized peak bars for interactive waveform display
 */

window.VVVAudio = (function () {
  function readFourCC(view, offset) {
    return (
      String.fromCharCode(view.getUint8(offset)) +
      String.fromCharCode(view.getUint8(offset + 1)) +
      String.fromCharCode(view.getUint8(offset + 2)) +
      String.fromCharCode(view.getUint8(offset + 3))
    );
  }

  /**
   * Parse WAV Uint8Array (or raw audio/l16 PCM) into { pcm: Int16Array, sampleRate: number }.
   */
  function parseAudioToPcm16(bytes, mimeType = 'audio/wav') {
    if (!bytes || bytes.length === 0) {
      throw new Error('Empty audio bytes');
    }

    const isRiff =
      bytes.length >= 12 &&
      bytes[0] === 0x52 && // R
      bytes[1] === 0x49 && // I
      bytes[2] === 0x46 && // F
      bytes[3] === 0x46;   // F

    if (!isRiff) {
      // Treat as headerless 24kHz mono signed 16-bit little-endian PCM (audio/l16)
      const rateMatch = String(mimeType).match(/rate=(\d+)/i);
      const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
      const evenLen = bytes.length - (bytes.length % 2);
      const aligned = bytes.slice(0, evenLen);
      const pcm = new Int16Array(aligned.buffer, aligned.byteOffset, aligned.byteLength / 2);
      return { pcm: new Int16Array(pcm), sampleRate };
    }

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let offset = 12; // skip "RIFF", size, "WAVE"
    let sampleRate = 24000;
    let numChannels = 1;
    let bitsPerSample = 16;
    let dataStart = -1;
    let dataSize = 0;

    while (offset + 8 <= bytes.length) {
      const chunkId = readFourCC(view, offset);
      const chunkSize = view.getUint32(offset + 4, true);
      const payloadStart = offset + 8;

      if (chunkId === 'fmt ' && chunkSize >= 16) {
        numChannels = view.getUint16(payloadStart + 2, true) || 1;
        sampleRate = view.getUint32(payloadStart + 4, true) || 24000;
        bitsPerSample = view.getUint16(payloadStart + 14, true) || 16;
      } else if (chunkId === 'data') {
        dataStart = payloadStart;
        dataSize = Math.min(chunkSize, bytes.length - payloadStart);
        break;
      }

      // Chunks are word-aligned (padded to even byte boundary)
      offset = payloadStart + chunkSize + (chunkSize % 2);
    }

    if (dataStart < 0 || dataSize <= 0) {
      throw new Error('WAV data chunk not found');
    }

    if (bitsPerSample !== 16) {
      // Basic fallback only if unexpected bit depth occurs
      throw new Error(`Unsupported WAV bit depth: ${bitsPerSample}`);
    }

    const frameCount = Math.floor(dataSize / (2 * numChannels));
    const mono = new Int16Array(frameCount);

    for (let i = 0; i < frameCount; i++) {
      const frameOffset = dataStart + i * 2 * numChannels;
      if (numChannels === 1) {
        mono[i] = view.getInt16(frameOffset, true);
      } else {
        let sum = 0;
        for (let c = 0; c < numChannels; c++) {
          sum += view.getInt16(frameOffset + c * 2, true);
        }
        mono[i] = Math.round(sum / numChannels);
      }
    }

    return { pcm: mono, sampleRate };
  }

  function resampleLinear(pcm, fromRate, toRate) {
    if (fromRate === toRate || pcm.length === 0) return pcm;
    const ratio = fromRate / toRate;
    const outLen = Math.max(1, Math.round(pcm.length / ratio));
    const out = new Int16Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const srcIdx = i * ratio;
      const i0 = Math.floor(srcIdx);
      const i1 = Math.min(pcm.length - 1, i0 + 1);
      const frac = srcIdx - i0;
      out[i] = Math.round(pcm[i0] * (1 - frac) + pcm[i1] * frac);
    }
    return out;
  }

  function applyEdgeFade(pcm, sampleRate, fadeMs = 6) {
    const out = new Int16Array(pcm);
    const fadeSamples = Math.min(Math.floor(out.length / 4), Math.floor((sampleRate * fadeMs) / 1000));
    if (fadeSamples <= 1) return out;
    for (let i = 0; i < fadeSamples; i++) {
      const g = 0.5 - 0.5 * Math.cos((Math.PI * i) / fadeSamples);
      out[i] = Math.round(out[i] * g);
      const tailIdx = out.length - 1 - i;
      out[tailIdx] = Math.round(out[tailIdx] * g);
    }
    return out;
  }

  /**
   * Stitch multiple { wavBytes, mimeType } chunks into one mono 16-bit PCM array.
   */
  function stitchChunks(chunks, gapMs = 250) {
    if (!chunks || chunks.length === 0) {
      throw new Error('No audio chunks to stitch');
    }

    const parsed = chunks.map((c) => parseAudioToPcm16(c.wavBytes, c.mimeType));
    const targetRate = parsed[0].sampleRate || 24000;
    const gapSamples = Math.max(0, Math.round((targetRate * Math.max(0, gapMs)) / 1000));

    const processed = parsed.map((p) => {
      const norm = resampleLinear(p.pcm, p.sampleRate, targetRate);
      return applyEdgeFade(norm, targetRate, 6);
    });

    let totalLen = 0;
    for (let i = 0; i < processed.length; i++) {
      totalLen += processed[i].length;
      if (i < processed.length - 1) totalLen += gapSamples;
    }

    const merged = new Int16Array(totalLen);
    let cursor = 0;
    for (let i = 0; i < processed.length; i++) {
      merged.set(processed[i], cursor);
      cursor += processed[i].length;
      if (i < processed.length - 1) {
        cursor += gapSamples; // Int16Array is zero-initialized (clean silence)
      }
    }

    return {
      pcm: merged,
      sampleRate: targetRate,
      durationSec: merged.length / targetRate
    };
  }

  /**
   * Pitch-preserving WSOLA (Waveform Similarity Overlap-Add) time-stretch.
   * Lets users export WAV/MP3 at 0.7x–1.6x without chipmunk/robot pitch shift
   * and without making another Gemini API call.
   */
  function timeStretchWSOLA(inputPcm, sampleRate, speed) {
    const rate = Math.max(0.5, Math.min(2.0, Number(speed) || 1.0));
    if (Math.abs(rate - 1.0) < 0.015 || inputPcm.length < sampleRate * 0.1) {
      return inputPcm;
    }

    const winSize = Math.round(sampleRate * 0.032) & ~1; // ~32ms window (768 samples at 24kHz)
    const synHop = Math.round(winSize / 2);              // 50% overlap (384 samples)
    const tol = Math.round(sampleRate * 0.012);          // +/-12ms search range for phase alignment
    const outLen = Math.max(winSize, Math.round(inputPcm.length / rate));

    const output = new Float32Array(outLen + winSize);
    const weight = new Float32Array(outLen + winSize);

    // Hann analysis/synthesis window
    const hann = new Float32Array(winSize);
    for (let i = 0; i < winSize; i++) {
      hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (winSize - 1));
    }

    // Seed first frame
    for (let i = 0; i < winSize && i < inputPcm.length; i++) {
      output[i] += inputPcm[i] * hann[i];
      weight[i] += hann[i];
    }

    let prevInPos = 0;
    let outPos = synHop;

    while (outPos + winSize < outLen + winSize) {
      const targetInPos = Math.round(outPos * rate);
      if (targetInPos >= inputPcm.length - 1) break;

      // Natural continuation position right after previous frame's hop
      const natPos = prevInPos + synHop;
      const searchStart = Math.max(0, targetInPos - tol);
      const searchEnd = Math.min(Math.max(0, inputPcm.length - winSize), targetInPos + tol);

      let bestPos = Math.max(0, Math.min(searchEnd, targetInPos));

      if (natPos + synHop < inputPcm.length && searchEnd > searchStart) {
        let bestScore = -Infinity;
        // Stride by 2 for crisp mobile performance while maintaining phase alignment
        for (let cand = searchStart; cand <= searchEnd; cand += 2) {
          let corr = 0;
          let energy = 0;
          for (let j = 0; j < synHop; j += 2) {
            const a = inputPcm[natPos + j];
            const b = inputPcm[cand + j];
            corr += a * b;
            energy += b * b;
          }
          const score = corr / Math.sqrt(energy + 1e-6);
          if (score > bestScore) {
            bestScore = score;
            bestPos = cand;
          }
        }
      }

      for (let i = 0; i < winSize; i++) {
        const srcIdx = bestPos + i;
        if (srcIdx >= inputPcm.length) break;
        const w = hann[i];
        output[outPos + i] += inputPcm[srcIdx] * w;
        weight[outPos + i] += w;
      }

      prevInPos = bestPos;
      outPos += synHop;
    }

    const result = new Int16Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const sample = weight[i] > 1e-5 ? output[i] / weight[i] : 0;
      result[i] = Math.max(-32768, Math.min(32767, Math.round(sample)));
    }
    return result;
  }

  /**
   * Encode mono Int16Array PCM into a standard RIFF WAV Uint8Array.
   */
  function encodeWav(pcm, sampleRate = 24000) {
    const numChannels = 1;
    const bitsPerSample = 16;
    const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
    const blockAlign = (numChannels * bitsPerSample) / 8;
    const dataBytes = pcm.length * 2;
    const buffer = new ArrayBuffer(44 + dataBytes);
    const view = new DataView(buffer);

    const writeStr = (off, str) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(off + i, str.charCodeAt(i));
      }
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataBytes, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);           // PCM chunk size
    view.setUint16(20, 1, true);            // PCM format = 1
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);
    writeStr(36, 'data');
    view.setUint32(40, dataBytes, true);

    let pos = 44;
    for (let i = 0; i < pcm.length; i++) {
      view.setInt16(pos, pcm[i], true);
      pos += 2;
    }

    return new Blob([buffer], { type: 'audio/wav' });
  }

  /**
   * Encode mono Int16Array PCM into MP3 (128 kbps) using bundled offline lame.min.js.
   */
  function encodeMp3(pcm, sampleRate = 24000, kbps = 128) {
    if (typeof window.lamejs === 'undefined' || !window.lamejs.Mp3Encoder) {
      throw new Error('MP3 encoder not loaded');
    }

    const encoder = new window.lamejs.Mp3Encoder(1, sampleRate, kbps);
    const blockSize = 1152;
    const mp3Chunks = [];

    for (let i = 0; i < pcm.length; i += blockSize) {
      const slice = pcm.subarray(i, i + blockSize);
      const buf = encoder.encodeBuffer(slice);
      if (buf && buf.length > 0) {
        mp3Chunks.push(new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength).slice());
      }
    }

    const flush = encoder.flush();
    if (flush && flush.length > 0) {
      mp3Chunks.push(new Uint8Array(flush.buffer, flush.byteOffset, flush.byteLength).slice());
    }

    return new Blob(mp3Chunks, { type: 'audio/mpeg' });
  }

  /**
   * Extract normalized waveform peak bars (0.12 .. 1.0) for canvas visualizer.
   */
  function extractPeaks(pcm, barCount = 64) {
    if (!pcm || pcm.length === 0) return new Array(barCount).fill(0.15);
    const step = Math.max(1, Math.floor(pcm.length / barCount));
    const raw = [];
    let maxVal = 1;

    for (let i = 0; i < barCount; i++) {
      const start = i * step;
      const end = Math.min(pcm.length, start + step);
      let peak = 0;
      for (let j = start; j < end; j++) {
        const a = Math.abs(pcm[j]);
        if (a > peak) peak = a;
      }
      raw.push(peak);
      if (peak > maxVal) maxVal = peak;
    }

    return raw.map((v) => Math.max(0.12, Math.min(1, v / maxVal)));
  }

  return {
    parseAudioToPcm16,
    stitchChunks,
    timeStretchWSOLA,
    encodeWav,
    encodeMp3,
    extractPeaks
  };
})();
