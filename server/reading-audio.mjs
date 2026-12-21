import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { masterKey, getMaster, pendingMaster, beginMaster, finishMaster } from './audio-master.mjs';
import { mixReadingAudio } from './audio-mix.mjs';

export const MAX_AUDIO_SCRIPT_CHARS = 20_000;
const AUTH_TTL_MS = 24 * 60 * 60 * 1000;
const SAMPLE_RATE = 24_000;
const MAX_RECORDING_BYTES = 32 * 1024 * 1024;
const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_MAX_BYTES = 64 * 1024 * 1024;

const stateKey = Symbol.for('myAeon.shared-tts-cache.v1');
const state = (globalThis[stateKey] ||= {
  cache: new Map(),
  inFlight: new Map(),
  bytes: 0,
});

export class ReadingAudioError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = 'ReadingAudioError';
    this.status = status;
  }
}

export function cleanSpeechText(text) {
  return String(text ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\[(?:pause|breath|music|silence)[^\]]*\]/gi, '')
    .replace(/^\s*(?:#{1,6}\s+|[-*•]\s+)/gm, '')
    .replace(/[*_`]/g, '')
    .replace(/&/g, ' and ')
    .replace(/°/g, ' degrees')
    .replace(/[\u2648-\u2653]/g, '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function splitSpeechText(script, limit = 1900) {
  if (limit < 2 || limit > 2000) throw new Error('Invalid speech chunk limit');
  const chunks = [];
  let remaining = String(script || '').trim();
  while (remaining.length > limit) {
    const windowText = remaining.slice(0, limit);
    const sentences = [...windowText.matchAll(/[.!?](?:[”"']?)(?=\s)/g)];
    const last = sentences[sentences.length - 1];
    let boundary = last ? last.index + last[0].length : windowText.lastIndexOf(' ');
    if (boundary < limit / 3) boundary = windowText.lastIndexOf(' ');
    if (boundary < 1) boundary = limit;
    const code = remaining.charCodeAt(boundary - 1);
    if (code >= 0xd800 && code <= 0xdbff) boundary -= 1;
    chunks.push(remaining.slice(0, boundary).trim());
    remaining = remaining.slice(boundary).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}

export function resolveVoiceModel(model = 'aura-2', voice = 'thalia-en') {
  if (/^aura-(?:2-)?[a-z]+-[a-z]{2}$/.test(model)) return model;
  if (/^aura-(?:2-)?[a-z]+-[a-z]{2}$/.test(voice)) return voice;
  if (!/^aura(?:-2)?$/.test(model) || !/^[a-z]+-[a-z]{2}$/.test(voice)) {
    throw new ReadingAudioError('Reading audio has an invalid voice configuration.', 503);
  }
  return `${model}-${voice}`;
}

export function getReadingAudioConfig(env = process.env) {
  const apiKey = String(env.DEEPGRAM_API_KEY || '').trim();
  if (!apiKey) {
    throw new ReadingAudioError('Audio narration is not configured on this server.', 503);
  }
  const model = resolveVoiceModel(env.DEEPGRAM_MODEL, env.DEEPGRAM_VOICE);
  const rawTimeout = Number(env.DEEPGRAM_TIMEOUT_MS ?? 300_000);
  const timeoutMs = Number.isFinite(rawTimeout) && rawTimeout >= 1000
    ? Math.min(rawTimeout, 300_000)
    : 300_000;
  return { apiKey, model, timeoutMs };
}

export function audioServiceConfigured(env = process.env) {
  return Boolean(String(env.DEEPGRAM_API_KEY || '').trim());
}

function signatureFor(script, expiresAt, apiKey) {
  return createHmac('sha256', apiKey)
    .update(`myAeon:reading-audio:v1\n${expiresAt}\n${script}`)
    .digest('hex');
}

export function authorizeReadingAudio(script, env = process.env) {
  const apiKey = String(env.DEEPGRAM_API_KEY || '').trim();
  if (!apiKey) return undefined;
  const expiresAt = Date.now() + AUTH_TTL_MS;
  return { expiresAt, signature: signatureFor(script, expiresAt, apiKey) };
}

export function verifyReadingAudio(script, auth, apiKey) {
  if (!auth || !Number.isSafeInteger(auth.expiresAt) || auth.expiresAt <= Date.now()
    || auth.expiresAt > Date.now() + AUTH_TTL_MS || !/^[a-f0-9]{64}$/.test(auth.signature || '')) {
    return false;
  }
  return timingSafeEqual(
    Buffer.from(auth.signature, 'hex'),
    Buffer.from(signatureFor(script, auth.expiresAt, apiKey), 'hex'),
  );
}

/** Build a clean spoken script from a structured reading payload. */
export function buildSpokenScriptFromReading(reading) {
  const horizons = {
    Today: 'For today',
    '3 Days': 'Over the next three days',
    Week: 'For the coming week',
    Month: 'For the coming month',
  };
  const paragraphs = [
    reading.greeting,
    reading.summary,
    'This is a symbolic reflection, rather than a prediction.',
  ];
  const sections = Array.isArray(reading.sections) ? reading.sections : [];
  for (const [timeframe, transition] of Object.entries(horizons)) {
    if (!sections.some((s) => s.timeframe === timeframe)) continue;
    paragraphs.push(`${transition}.`);
    for (const section of sections.filter((s) => s.timeframe === timeframe)) {
      paragraphs.push(`Turning to ${String(section.title || '').toLowerCase()}. ${section.body}`);
    }
  }
  const insights = Array.isArray(reading.planetInsights) ? reading.planetInsights : [];
  if (insights.length) {
    paragraphs.push('Now, a closer look at the planets.');
    for (const insight of insights) {
      paragraphs.push(`${insight.title}. ${insight.body} ${insight.reflection || ''}`);
    }
  }
  if (reading.affirmation) {
    paragraphs.push(`To close, your affirmation. ${reading.affirmation}`);
  }
  const cleaned = cleanSpeechText(paragraphs.join('\n\n'));
  if (cleaned.length <= MAX_AUDIO_SCRIPT_CHARS) return cleaned;
  const prefix = cleaned.slice(0, MAX_AUDIO_SCRIPT_CHARS - 300);
  const lastPeriod = Math.max(prefix.lastIndexOf('.'), prefix.lastIndexOf('?'), prefix.lastIndexOf('!'));
  return cleanSpeechText(`${lastPeriod > 0 ? prefix.slice(0, lastPeriod + 1) : prefix}\n\n${reading.affirmation || ''}`);
}

export function pcmToWav(pcm, sampleRate = SAMPLE_RATE) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

function getCached(key) {
  const entry = state.cache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    state.cache.delete(key);
    state.bytes -= entry.data.length;
    return undefined;
  }
  state.cache.delete(key);
  state.cache.set(key, entry);
  return entry.data;
}

function putCached(key, data) {
  if (data.length > CACHE_MAX_BYTES) return;
  const prev = state.cache.get(key);
  if (prev) {
    state.bytes -= prev.data.length;
    state.cache.delete(key);
  }
  for (const [oldKey, entry] of state.cache) {
    if (entry.expiresAt <= Date.now() || state.bytes + data.length > CACHE_MAX_BYTES) {
      state.cache.delete(oldKey);
      state.bytes -= entry.data.length;
    }
  }
  state.cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
  state.bytes += data.length;
}

async function requestChunk(text, config, signal, fetchImpl = globalThis.fetch) {
  const url = new URL('https://api.deepgram.com/v1/speak');
  url.search = new URLSearchParams({
    model: config.model,
    encoding: 'linear16',
    container: 'none',
    sample_rate: String(SAMPLE_RATE),
  }).toString();
  const response = await fetchImpl(url, {
    method: 'POST',
    headers: { Authorization: `Token ${config.apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal,
    cache: 'no-store',
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new ReadingAudioError(
      response.status === 429
        ? 'The voice service is busy. Please try again shortly.'
        : 'Could not generate reading audio. Please try again.',
      response.status === 429 ? 429 : 502,
    );
  }
  if (!response.headers.get('content-type')?.startsWith('audio/') || !response.body) {
    await response.body?.cancel();
    throw new ReadingAudioError('The voice service returned invalid audio.', 502);
  }
  const buffers = [];
  let size = 0;
  const reader = response.body.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_RECORDING_BYTES) {
        await reader.cancel();
        throw new ReadingAudioError('The generated recording is too large.', 502);
      }
      buffers.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  if (!size || size % 2) {
    throw new ReadingAudioError('The voice service returned incomplete audio.', 502);
  }
  return Buffer.concat(buffers);
}

/**
 * Synthesize spoken narration for a cleaned script via Deepgram Aura.
 * Reuses the shared audio-master PCM cache across Next.js and server.mjs.
 */
export async function synthesizeSpeechWav(script, config, { fetchImpl = globalThis.fetch } = {}) {
  const sharedKey = masterKey(script, config.model, config.apiKey);
  const master = getMaster(sharedKey);
  if (master) return pcmToWav(master);
  const sharedPending = pendingMaster(sharedKey);
  if (sharedPending) return pcmToWav(await sharedPending);

  const scope = createHash('sha256').update(`${config.apiKey}\n${config.model}`).digest('hex');
  const key = createHash('sha256').update(`${scope}\nreading\n${script}`).digest('hex');
  const existing = getCached(key);
  if (existing) return existing;
  const pending = state.inFlight.get(key);
  if (pending) return pending;
  if (state.inFlight.size >= 2) {
    throw new ReadingAudioError('Reading audio is busy. Please try again shortly.', 429);
  }

  beginMaster(sharedKey);
  const task = (async () => {
    const signal = AbortSignal.timeout(config.timeoutMs);
    const texts = splitSpeechText(script);
    const chunks = new Array(texts.length);
    const cancellation = new AbortController();
    const chunkSignal = AbortSignal.any([signal, cancellation.signal]);
    let nextIndex = 0;
    let total = 0;
    const worker = async () => {
      while (nextIndex < texts.length) {
        chunkSignal.throwIfAborted();
        const index = nextIndex++;
        const text = texts[index];
        const chunkKey = createHash('sha256').update(`${scope}\nchunk\n${text}`).digest('hex');
        let chunk = getCached(chunkKey);
        if (!chunk) {
          chunk = await requestChunk(text, config, chunkSignal, fetchImpl);
          putCached(chunkKey, chunk);
        }
        total += chunk.length;
        if (total > MAX_RECORDING_BYTES) {
          throw new ReadingAudioError('The generated recording is too large.', 502);
        }
        chunks[index] = chunk;
      }
    };
    let failure;
    const workers = Array.from({ length: Math.min(2, texts.length) }, () => worker().catch((err) => {
      if (!cancellation.signal.aborted) {
        failure = err;
        cancellation.abort(err);
      }
    }));
    await Promise.all(workers);
    if (failure) throw failure;
    const pcm = Buffer.concat(chunks);
    if (pcm.length > 600 * SAMPLE_RATE * 2) {
      throw new ReadingAudioError('This narration exceeded ten minutes. Please generate a shorter reading.', 422);
    }
    finishMaster(sharedKey, pcm);
    const wav = pcmToWav(pcm);
    putCached(key, wav);
    return wav;
  })();
  state.inFlight.set(key, task);
  try {
    return await task;
  } catch (error) {
    finishMaster(sharedKey, undefined, error);
    throw error;
  } finally {
    state.inFlight.delete(key);
  }
}

/**
 * High-level synthesis helper for /agent/v1/audio and synthesize_reading_audio.
 * Mixes with reading-ambience.m4a when ambience=true and FFmpeg is available,
 * falling back cleanly to voice-only WAV when FFmpeg is unavailable.
 */
export async function synthesizeAgentAudio(script, {
  ambience = true,
  config = getReadingAudioConfig(),
  fetchImpl = globalThis.fetch,
  mixImpl = mixReadingAudio,
} = {}) {
  const wav = await synthesizeSpeechWav(script, config, { fetchImpl });
  const durationSeconds = +Math.max(0, (wav.length - 44) / (SAMPLE_RATE * 2)).toFixed(2);
  if (!ambience) {
    return {
      buffer: wav,
      mimeType: 'audio/wav',
      ext: 'wav',
      durationSeconds,
      voice: config.model,
      ambienceApplied: false,
    };
  }
  try {
    const mixed = await mixImpl(wav);
    return {
      buffer: mixed,
      mimeType: 'audio/mp4',
      ext: 'm4a',
      durationSeconds,
      voice: config.model,
      ambienceApplied: true,
    };
  } catch {
    return {
      buffer: wav,
      mimeType: 'audio/wav',
      ext: 'wav',
      durationSeconds,
      voice: config.model,
      ambienceApplied: false,
      warning: 'Ambient mix unavailable; returned voice-only WAV.',
    };
  }
}
