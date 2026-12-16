import { randomBytes } from 'node:crypto';

const storeKey = Symbol.for('myAeon.handoffs.v1');
const state = (globalThis[storeKey] ||= new Map());

const TTL_MS = 15 * 60 * 1000;
const MAX_ENTRIES = 64;
const MAX_ENTRY_BYTES = 4 * 1024 * 1024;
const MAX_TOTAL_BYTES = 32 * 1024 * 1024;

function prune(now = Date.now()) {
  for (const [token, item] of state) {
    if (item.expires <= now) state.delete(token);
  }
}

export function createHandoff(payload, now = Date.now()) {
  prune(now);
  const copy = structuredClone(payload);
  const bytes = Buffer.byteLength(JSON.stringify(copy));
  if (bytes > MAX_ENTRY_BYTES) {
    throw new Error('Handoff payload exceeds size limit.');
  }
  let total = [...state.values()].reduce((sum, item) => sum + item.bytes, 0);
  while (state.size && (state.size >= MAX_ENTRIES || total + bytes > MAX_TOTAL_BYTES)) {
    const oldest = state.keys().next().value;
    total -= state.get(oldest).bytes;
    state.delete(oldest);
  }
  const token = randomBytes(32).toString('hex');
  const expires = now + TTL_MS;
  state.set(token, { payload: copy, bytes, expires });
  return { token, expiresAt: new Date(expires).toISOString() };
}

export function claimHandoff(token, now = Date.now()) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null;
  prune(now);
  const item = state.get(token);
  if (!item || item.expires <= now) {
    state.delete(token);
    return null;
  }
  // Single-use claim: delete immediately upon retrieval.
  state.delete(token);
  return structuredClone(item.payload);
}

export function clearHandoffsForTests() {
  state.clear();
}
