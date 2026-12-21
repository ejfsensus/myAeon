import { randomBytes } from 'node:crypto';

const storeKey = Symbol.for('myAeon.agent-audio-blobs.v1');
const state = (globalThis[storeKey] ||= new Map());

const DEFAULT_TTL_MS = 30 * 60 * 1000;
const MAX_ENTRIES = 64;
const MAX_ENTRY_BYTES = 20 * 1024 * 1024;
const MAX_TOTAL_BYTES = 64 * 1024 * 1024;

function prune(now = Date.now()) {
  for (const [token, entry] of state) {
    if (entry.expires <= now) state.delete(token);
  }
}

export function createAudioStore({
  ttlMs = DEFAULT_TTL_MS,
  maxEntries = MAX_ENTRIES,
  maxEntryBytes = MAX_ENTRY_BYTES,
  maxTotalBytes = MAX_TOTAL_BYTES,
  backingMap = state,
} = {}) {
  function storeAudioBlob({
    buffer,
    mimeType,
    ext,
    durationSeconds = null,
    title = 'myAeon Audio',
    meta = {},
    now = Date.now(),
  }) {
    if (!Buffer.isBuffer(buffer) || !buffer.length) {
      throw new Error('Cannot store empty audio buffer.');
    }
    if (buffer.length > maxEntryBytes) {
      throw new Error('Audio recording exceeds size limit.');
    }
    for (const [k, entry] of backingMap) {
      if (entry.expires <= now) backingMap.delete(k);
    }
    let total = 0;
    for (const entry of backingMap.values()) total += entry.bytes;
    while (backingMap.size && (backingMap.size >= maxEntries || total + buffer.length > maxTotalBytes)) {
      const oldest = backingMap.keys().next().value;
      total -= backingMap.get(oldest).bytes;
      backingMap.delete(oldest);
    }
    const token = randomBytes(32).toString('hex');
    const expires = now + ttlMs;
    backingMap.set(token, {
      buffer,
      bytes: buffer.length,
      mimeType,
      ext,
      durationSeconds,
      title,
      meta,
      expires,
    });
    return {
      token,
      ext,
      mimeType,
      bytes: buffer.length,
      expiresAt: new Date(expires).toISOString(),
    };
  }

  function getAudioBlob(token, ext, now = Date.now()) {
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null;
    const entry = backingMap.get(token);
    if (!entry) return null;
    if (entry.expires <= now) {
      backingMap.delete(token);
      return null;
    }
    if (ext && entry.ext !== ext) return null;
    return entry;
  }

  function clear() {
    backingMap.clear();
  }

  return { storeAudioBlob, getAudioBlob, clear };
}

export const defaultAudioStore = createAudioStore();

export function parseByteRange(rangeHeader, totalLength) {
  if (!rangeHeader || typeof rangeHeader !== 'string') return null;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match) return { invalid: true };
  const [, startRaw, endRaw] = match;
  if (!startRaw && !endRaw) return { invalid: true };
  let start;
  let end;
  if (!startRaw) {
    const suffix = Number(endRaw);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return { invalid: true };
    start = Math.max(0, totalLength - suffix);
    end = totalLength - 1;
  } else {
    start = Number(startRaw);
    end = endRaw ? Number(endRaw) : totalLength - 1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= totalLength || end < start) {
      return { invalid: true };
    }
    end = Math.min(end, totalLength - 1);
  }
  return { start, end, length: end - start + 1 };
}

export function clearAudioBlobsForTests() {
  prune(Number.MAX_SAFE_INTEGER);
  state.clear();
}
