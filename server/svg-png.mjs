/**
 * SVG -> PNG rasteriser for myAeon sky snapshots.
 *
 * Uses @resvg/resvg-js (prebuilt native bindings, no shell-outs). The wheel SVGs
 * draw zodiac and planet glyphs (U+2609, U+263D, U+263F, U+2640-U+2647,
 * U+2648-U+2653, U+211E) with "DejaVu Sans", so DejaVu fonts are loaded
 * explicitly when present (fonts-dejavu-core is installed in the Dockerfile)
 * and system fonts are used as fallback. Rendering is bounded: output width is
 * clamped, concurrent renders are limited, and identical dated renders are
 * memoised in a small LRU cache.
 */

import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

export const PNG_BASE_WIDTH = 500; // intrinsic width of the wheel SVG (viewBox 0 0 500 548)
export const PNG_DEFAULT_WIDTH = 1000; // 2x retina
export const PNG_MIN_WIDTH = 250;
export const PNG_MAX_WIDTH = 2000;
export const PNG_MIN_SCALE = 0.5;
export const PNG_MAX_SCALE = 4;
const MAX_CONCURRENT_RENDERS = 2;
const MAX_QUEUED_RENDERS = 16;
const CACHE_MAX_ENTRIES = 32;
const CACHE_MAX_BYTES = 16 * 1024 * 1024;

const DEJAVU_CANDIDATES = [
  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf',
  '/usr/share/fonts/dejavu/DejaVuSans.ttf',
  '/usr/share/fonts/TTF/DejaVuSans.ttf',
  '/Library/Fonts/DejaVuSans.ttf',
];

export class PngRenderError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.status = status;
  }
}

let resvgModulePromise = null;
function loadResvg() {
  if (!resvgModulePromise) {
    resvgModulePromise = import('@resvg/resvg-js').catch((error) => {
      resvgModulePromise = null;
      throw error;
    });
  }
  return resvgModulePromise;
}

export function findDejaVuFontFiles() {
  return DEJAVU_CANDIDATES.filter((file) => {
    try { return existsSync(file); } catch { return false; }
  });
}

let availabilityPromise = null;
/** True when the native renderer loads on this platform. Cached after first call. */
export function pngRendererAvailable() {
  if (!availabilityPromise) {
    availabilityPromise = loadResvg().then(() => true, () => false);
  }
  return availabilityPromise;
}

function parseNumber(raw, name) {
  const text = String(raw).trim();
  if (!/^\d+(?:\.\d+)?$/.test(text)) {
    throw new PngRenderError('Invalid ' + name + ' value.', 400);
  }
  return Number(text);
}

/**
 * Resolve the output width from optional ?width= / ?scale= query params.
 * Returns an integer pixel width within [PNG_MIN_WIDTH, PNG_MAX_WIDTH].
 */
export function resolvePngWidth({ width, scale } = {}) {
  const hasWidth = width !== undefined && width !== null && String(width).trim() !== '';
  const hasScale = scale !== undefined && scale !== null && String(scale).trim() !== '';
  if (hasWidth && hasScale) {
    throw new PngRenderError('Provide either width or scale, not both.', 400);
  }
  if (hasWidth) {
    const value = parseNumber(width, 'width');
    if (!Number.isInteger(value) || value < PNG_MIN_WIDTH || value > PNG_MAX_WIDTH) {
      throw new PngRenderError('width must be an integer between ' + PNG_MIN_WIDTH + ' and ' + PNG_MAX_WIDTH + ' pixels.', 400);
    }
    return value;
  }
  if (hasScale) {
    const value = parseNumber(scale, 'scale');
    if (value < PNG_MIN_SCALE || value > PNG_MAX_SCALE) {
      throw new PngRenderError('scale must be between ' + PNG_MIN_SCALE + ' and ' + PNG_MAX_SCALE + '.', 400);
    }
    const px = Math.round(PNG_BASE_WIDTH * value);
    return Math.min(PNG_MAX_WIDTH, Math.max(PNG_MIN_WIDTH, px));
  }
  return PNG_DEFAULT_WIDTH;
}

// --- bounded concurrency -----------------------------------------------------
let active = 0;
const waiting = [];
function acquire() {
  if (active < MAX_CONCURRENT_RENDERS) {
    active += 1;
    return Promise.resolve();
  }
  if (waiting.length >= MAX_QUEUED_RENDERS) {
    return Promise.reject(new PngRenderError('PNG renderer is busy. Please retry shortly.', 503));
  }
  return new Promise((resolve) => waiting.push(resolve));
}
function release() {
  const next = waiting.shift();
  if (next) next();
  else active -= 1;
}

// --- small LRU cache -----------------------------------------------------------
const cache = new Map();
let cacheBytes = 0;
function cacheGet(key) {
  const hit = cache.get(key);
  if (!hit) return null;
  cache.delete(key);
  cache.set(key, hit);
  return hit;
}
function cacheSet(key, value) {
  if (value.buffer.length > CACHE_MAX_BYTES) return;
  cache.set(key, value);
  cacheBytes += value.buffer.length;
  while (cache.size > CACHE_MAX_ENTRIES || cacheBytes > CACHE_MAX_BYTES) {
    const oldest = cache.keys().next().value;
    cacheBytes -= cache.get(oldest).buffer.length;
    cache.delete(oldest);
  }
}
export function clearPngCacheForTests() {
  cache.clear();
  cacheBytes = 0;
}

/**
 * Rasterise a sanitized wheel SVG to PNG at the given pixel width.
 * @returns {Promise<{ buffer: Buffer, width: number, height: number }>}
 */
export async function renderSvgToPng(svg, { width = PNG_DEFAULT_WIDTH, cache = false } = {}) {
  const px = Math.min(PNG_MAX_WIDTH, Math.max(PNG_MIN_WIDTH, Math.round(Number(width) || PNG_DEFAULT_WIDTH)));
  const key = cache ? createHash('sha256').update(String(px)).update('\0').update(svg).digest('hex') : null;
  if (key) {
    const hit = cacheGet(key);
    if (hit) return hit;
  }
  let mod;
  try {
    mod = await loadResvg();
  } catch {
    throw new PngRenderError('PNG snapshot rendering is not available on this server.', 503);
  }
  await acquire();
  try {
    if (key) {
      const hit = cacheGet(key);
      if (hit) return hit;
    }
    const fontFiles = findDejaVuFontFiles();
    const rendered = await mod.renderAsync(svg, {
      fitTo: { mode: 'width', value: px },
      font: {
        loadSystemFonts: true,
        ...(fontFiles.length ? { fontFiles } : {}),
        defaultFontFamily: 'DejaVu Sans',
        sansSerifFamily: 'DejaVu Sans',
        serifFamily: 'DejaVu Serif',
      },
      shapeRendering: 2,
      textRendering: 1,
    });
    const result = {
      buffer: Buffer.from(rendered.asPng()),
      width: rendered.width,
      height: rendered.height,
    };
    if (key) cacheSet(key, result);
    return result;
  } catch (error) {
    if (error instanceof PngRenderError) throw error;
    throw new PngRenderError('Failed to render PNG snapshot.', 500);
  } finally {
    release();
  }
}
