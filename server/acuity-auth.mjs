import { createHash } from 'node:crypto';

export const PRM_PREFIX = '/.well-known/oauth-protected-resource';
const DEFAULT_AUTHORIZATION_SERVER = 'https://auth.acuity.institute/api/auth';
const DEFAULT_SCOPES = ['openid', 'profile', 'offline_access'];
const MAX_CACHE = 10_000;
const NEGATIVE_TTL_MS = 10_000;

export class ValidatorUnavailableError extends Error {
  constructor(message = 'Authentication backend unavailable.') {
    super(message);
    this.name = 'ValidatorUnavailableError';
  }
}

function parsePositiveNumber(raw, fallback, min) {
  if (raw === undefined || raw === null || raw === '') return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, n);
}

export function normalizeAuthHeader(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^(bearer|basic)\s+/i.test(trimmed)) return trimmed;
  return `Bearer ${trimmed}`;
}

export function resourceMetadataUrl(resource) {
  const trimmed = String(resource || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const path = parsed.pathname.replace(/\/+$/, '');
    return `${parsed.origin}${PRM_PREFIX}${path}`;
  } catch {
    return '';
  }
}

export function readAuthSettings(options = {}, env = process.env, fallbackOrigin = 'https://myaeon.acuity.institute') {
  const origin = String(options.publicOrigin ?? env.MYAEON_PUBLIC_ORIGIN ?? fallbackOrigin)
    .trim()
    .replace(/\/+$/, '');

  const authValidateUrl = String(options.authValidateUrl ?? env.AUTH_VALIDATE_URL ?? '').trim();
  const authValidateAuth = normalizeAuthHeader(options.authValidateAuth ?? env.AUTH_VALIDATE_AUTH ?? '');
  const authValidateTimeoutSec = parsePositiveNumber(
    options.authValidateTimeout ?? env.AUTH_VALIDATE_TIMEOUT,
    3.0,
    0.5,
  );
  const authCacheTtlSec = parsePositiveNumber(
    options.authCacheTtl ?? env.AUTH_CACHE_TTL,
    60.0,
    1.0,
  );

  const rawResource = String(options.oauthResource ?? env.OAUTH_RESOURCE ?? '').trim();
  const oauthResource = rawResource || `${origin}/agent/mcp`;

  const rawAuthServer = String(
    options.oauthAuthorizationServer ?? env.OAUTH_AUTHORIZATION_SERVER ?? DEFAULT_AUTHORIZATION_SERVER,
  ).trim().replace(/\/+$/, '');
  const oauthAuthorizationServer = rawAuthServer || DEFAULT_AUTHORIZATION_SERVER;

  const rawScopes = options.oauthScopes ?? env.OAUTH_SCOPES;
  const parsedScopes = Array.isArray(rawScopes)
    ? rawScopes.map(s => String(s).trim()).filter(Boolean)
    : String(rawScopes || '').split(/\s+/).map(s => s.trim()).filter(Boolean);
  const oauthScopes = parsedScopes.length ? parsedScopes : [...DEFAULT_SCOPES];

  const prmUrl = resourceMetadataUrl(oauthResource);
  const prmPaths = new Set([PRM_PREFIX]);
  if (prmUrl) {
    try {
      prmPaths.add(new URL(prmUrl).pathname);
    } catch {
      // Ignore malformed URL
    }
  }

  return {
    publicOrigin: origin,
    authValidateUrl,
    authValidateAuth,
    authValidateTimeoutMs: Math.round(authValidateTimeoutSec * 1000),
    authCacheTtlMs: Math.round(authCacheTtlSec * 1000),
    oauthResource,
    oauthAuthorizationServer,
    oauthScopes,
    prmUrl,
    prmPaths,
  };
}

export function extractCredential(req) {
  const authHeader = String(req.headers?.authorization || '').trim();
  if (/^bearer\s+/i.test(authHeader)) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, scheme: 'bearer' };
  }
  const apiKeyHeader = req.headers?.['x-api-key'];
  const apiKey = Array.isArray(apiKeyHeader)
    ? String(apiKeyHeader[0] || '').trim()
    : String(apiKeyHeader || '').trim();
  if (apiKey) return { token: apiKey, scheme: 'x-api-key' };
  return { token: '', scheme: null };
}

export function buildWwwAuthenticate({ realm = 'myaeon-mcp', error = null, prmUrl = '' } = {}) {
  const parts = [`Bearer realm="${realm}"`];
  if (error) parts.push(`error="${error}"`);
  if (prmUrl) parts.push(`resource_metadata="${prmUrl}"`);
  return parts.join(', ');
}

export function buildProtectedResourceMetadata(settings) {
  return {
    resource: settings.oauthResource,
    authorization_servers: [settings.oauthAuthorizationServer],
    bearer_methods_supported: ['header'],
    scopes_supported: settings.oauthScopes,
    resource_name: 'myAeon MCP',
    resource_documentation: `${settings.publicOrigin}/agent/v1/methodology`,
  };
}

function cacheDigest(token, resource) {
  return createHash('sha256')
    .update(`${resource || ''}\0${token}`)
    .digest('hex');
}

export function createAcuityValidator({
  url,
  authHeader = '',
  timeoutMs = 3000,
  ttlMs = 60_000,
  resource = '',
  fetchImpl = globalThis.fetch,
  nowMs = () => performance.now(),
  wallClockMs = () => Date.now(),
} = {}) {
  const cache = new Map();

  function pruneAndStore(key, expiresAt, value) {
    const now = nowMs();
    if (cache.size >= MAX_CACHE) {
      for (const [k, entry] of cache) {
        if (entry.expiresAt <= now) cache.delete(k);
      }
      if (cache.size >= MAX_CACHE) cache.clear();
    }
    cache.set(key, { expiresAt, value });
  }

  async function validate(token) {
    const key = cacheDigest(token, resource);
    const now = nowMs();
    const cached = cache.get(key);
    if (cached && cached.expiresAt > now) {
      return cached.value;
    }

    const headers = { 'Content-Type': 'application/json' };
    if (authHeader) headers.Authorization = authHeader;

    const payload = resource ? { token, resource } : { token };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response;
    try {
      response = await fetchImpl(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
    } catch (error) {
      throw new ValidatorUnavailableError(error?.name || 'FetchError');
    } finally {
      clearTimeout(timer);
    }

    if (response.status >= 500 || response.status === 429) {
      throw new ValidatorUnavailableError(`HTTP ${response.status}`);
    }

    let ident = null;
    let entryTtlMs = Math.min(ttlMs, NEGATIVE_TTL_MS);

    if (response.status === 200) {
      let body;
      try {
        body = await response.json();
      } catch {
        throw new ValidatorUnavailableError('Invalid JSON from auth validator');
      }
      if (body && typeof body === 'object' && body.active === true) {
        const cid = body.sub || body.key_id || 'user';
        const kind = body.kind === 'oauth' || body.kind === 'apikey' ? body.kind : 'apikey';
        ident = { clientId: String(cid), kind };
        entryTtlMs = ttlMs;
        if (typeof body.exp === 'number' && Number.isFinite(body.exp)) {
          const remainingMs = body.exp * 1000 - wallClockMs();
          entryTtlMs = Math.min(entryTtlMs, remainingMs);
          if (entryTtlMs <= 0) {
            ident = null;
            entryTtlMs = Math.min(ttlMs, NEGATIVE_TTL_MS);
          }
        }
      }
    }

    pruneAndStore(key, nowMs() + entryTtlMs, ident);
    return ident;
  }

  return { validate, clearCache: () => cache.clear() };
}
