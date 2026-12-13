import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { secret } from './astrology-quota.mjs';

// Cloudflare Turnstile verification plus a short-lived signed "human pass"
// cookie, issued after a verified reading or Zeus session. Every failure denies.
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
export const HUMAN_CHECK_FAILED = 'We couldn’t confirm you’re human. Please try again.';
const PASS_COOKIE = 'aeon-human-pass';
const PASS_TTL_SECONDS = 60 * 60;

function headerValue(headers, name) {
  if (headers && typeof headers.get === 'function') return headers.get(name) ?? undefined;
  const value = headers?.[name];
  return Array.isArray(value) ? value[0] : value;
}

function clientIp(headers) {
  const ip = String(headerValue(headers, 'cf-connecting-ip') || '').trim();
  return ip && ip.length <= 64 ? ip : undefined;
}

export async function verifyTurnstile(token, expectedAction, remoteIp) {
  const secretKey = (process.env.TURNSTILE_SECRET || '').trim();
  const hostnames = new Set((process.env.TURNSTILE_HOSTNAMES || '')
    .split(',').map(hostname => hostname.trim().toLowerCase()).filter(Boolean));
  if (!secretKey || hostnames.size === 0 || typeof token !== 'string' || token.length === 0 || token.length > 2048) return false;
  try {
    const body = new URLSearchParams({ secret: secretKey, response: token });
    if (remoteIp) body.set('remoteip', remoteIp);
    const response = await fetch(SITEVERIFY, { method: 'POST', body, redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(10_000) });
    if (!response.ok) return false;
    const result = await response.json();
    return result?.success === true
      && result.action === expectedAction
      && hostnames.has(String(result.hostname || '').toLowerCase());
  } catch {
    return false;
  }
}

/** Verifies the token sent in the cf-turnstile-response request header. */
export function verifyRequestTurnstile(headers, expectedAction) {
  return verifyTurnstile(headerValue(headers, 'cf-turnstile-response'), expectedAction, clientIp(headers));
}

function sign(body) {
  return createHmac('sha256', secret()).update(`myAeon:human-pass:v1\n${body}`).digest('base64url');
}

export function issueHumanPass(now = Date.now()) {
  const expires = Math.floor(now / 1000) + PASS_TTL_SECONDS;
  const body = `${expires}.${randomBytes(12).toString('base64url')}`;
  return `${PASS_COOKIE}=${body}.${sign(body)}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=${PASS_TTL_SECONDS}`;
}

export function hasHumanPass(headers, now = Date.now()) {
  try {
    const value = String(headerValue(headers, 'cookie') || '').split(';').map(part => part.trim())
      .find(part => part.startsWith(`${PASS_COOKIE}=`))?.slice(PASS_COOKIE.length + 1);
    if (!value) return false;
    const parts = value.split('.');
    if (parts.length !== 3) return false;
    const [expires, nonce, signature] = parts;
    const expiresAt = Number(expires) * 1000;
    if (!/^\d{10}$/.test(expires) || expiresAt <= now || expiresAt > now + (PASS_TTL_SECONDS + 60) * 1000) return false;
    const expected = Buffer.from(sign(`${expires}.${nonce}`));
    const given = Buffer.from(signature);
    return expected.length === given.length && timingSafeEqual(expected, given);
  } catch {
    return false;
  }
}
