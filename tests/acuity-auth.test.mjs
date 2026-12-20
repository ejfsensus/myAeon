import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createAgentApi } from '../server/agent-api.mjs';
import { normalizeAuthHeader, resourceMetadataUrl } from '../server/acuity-auth.mjs';

async function startServer(t, handler) {
  const server = createServer(handler);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const { port } = server.address();
  return { server, baseUrl: `http://127.0.0.1:${port}` };
}

async function startAgentServer(t, options = {}) {
  const api = createAgentApi({
    astrology: { enabled: () => true, prepareStateless: async () => ({}) },
    searchLocations: async (q) => [{ city: q, nation: 'GB', latitude: 51.5, longitude: -0.1, timezone: 'Europe/London' }],
    ...options,
  });
  return startServer(t, async (req, res) => {
    if (!(await api.handle(req, res))) {
      res.writeHead(404);
      res.end('Not found');
    }
  });
}

test('helper utilities normalize service auth header and RFC 9728 URL', () => {
  assert.equal(normalizeAuthHeader('secret-token'), 'Bearer secret-token');
  assert.equal(normalizeAuthHeader('Bearer secret-token'), 'Bearer secret-token');
  assert.equal(normalizeAuthHeader('Basic abc'), 'Basic abc');
  assert.equal(normalizeAuthHeader(''), '');
  assert.equal(
    resourceMetadataUrl('https://myaeon.acuity.institute/agent/mcp'),
    'https://myaeon.acuity.institute/.well-known/oauth-protected-resource/agent/mcp',
  );
  assert.equal(
    resourceMetadataUrl('https://myaeon.acuity.institute/agent/mcp/'),
    'https://myaeon.acuity.institute/.well-known/oauth-protected-resource/agent/mcp',
  );
});

test('RFC 9728 Protected Resource Metadata endpoints serve discovery JSON, HEAD, CORS, and 404/405', async (t) => {
  const { baseUrl } = await startAgentServer(t, {
    apiKeys: [],
    publicOrigin: 'https://myaeon.acuity.institute',
    oauthResource: 'https://myaeon.acuity.institute/agent/mcp',
    oauthAuthorizationServer: 'https://auth.acuity.institute/api/auth',
    oauthScopes: ['openid', 'profile', 'offline_access'],
  });

  for (const path of [
    '/.well-known/oauth-protected-resource',
    '/.well-known/oauth-protected-resource/agent/mcp',
  ]) {
    const res = await fetch(`${baseUrl}${path}`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'public, max-age=300');
    assert.equal(res.headers.get('access-control-allow-origin'), '*');
    const body = await res.json();
    assert.equal(body.resource, 'https://myaeon.acuity.institute/agent/mcp');
    assert.deepEqual(body.authorization_servers, ['https://auth.acuity.institute/api/auth']);
    assert.deepEqual(body.bearer_methods_supported, ['header']);
    assert.deepEqual(body.scopes_supported, ['openid', 'profile', 'offline_access']);
    assert.equal(body.resource_name, 'myAeon MCP');
  }

  const headRes = await fetch(`${baseUrl}/.well-known/oauth-protected-resource/agent/mcp`, { method: 'HEAD' });
  assert.equal(headRes.status, 200);
  assert.equal(await headRes.text(), '');

  const optRes = await fetch(`${baseUrl}/.well-known/oauth-protected-resource/agent/mcp`, { method: 'OPTIONS' });
  assert.equal(optRes.status, 204);
  assert.equal(optRes.headers.get('access-control-allow-origin'), '*');

  const unknownRes = await fetch(`${baseUrl}/.well-known/oauth-protected-resource/other`);
  assert.equal(unknownRes.status, 404);

  const postRes = await fetch(`${baseUrl}/.well-known/oauth-protected-resource`, { method: 'POST' });
  assert.equal(postRes.status, 405);
});

test('Acuity.Auth validator authenticates OAuth tokens and acy_ keys (Bearer & x-api-key), challenges 401, caches, and rate-limits per sub', async (t) => {
  const receivedCalls = [];
  let wallMs = 1_700_000_000_000;
  let monoMs = 10_000;

  const mockAuth = await startServer(t, async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    receivedCalls.push({ auth: req.headers.authorization, body });

    if (req.headers.authorization !== 'Bearer svc-mcp-token') {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'unauthorized' }));
      return;
    }

    if (body.token === 'oauth-user-1') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        active: true,
        kind: 'oauth',
        sub: 'user_abc',
        client_id: 'cli_1',
        scope: 'openid profile',
        exp: Math.floor(wallMs / 1000) + 120,
        aud: body.resource,
      }));
      return;
    }

    if (body.token === 'acy_member_key_1') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        active: true,
        kind: 'apikey',
        key_id: 'key_99',
        sub: 'user_abc',
      }));
      return;
    }

    if (body.token === 'oauth-short-exp') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        active: true,
        kind: 'oauth',
        sub: 'user_short',
        exp: Math.floor(wallMs / 1000) + 5,
      }));
      return;
    }

    if (body.token === 'acy_user_2') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        active: true,
        kind: 'apikey',
        key_id: 'key_2',
        sub: 'user_xyz',
      }));
      return;
    }

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ active: false }));
  });

  const { baseUrl } = await startAgentServer(t, {
    apiKeys: ['static-fallback-key'],
    publicOrigin: 'https://myaeon.acuity.institute',
    authValidateUrl: `${mockAuth.baseUrl}/internal/apikeys/validate`,
    authValidateAuth: 'svc-mcp-token', // verifies auto Bearer prefix
    authCacheTtl: 60,
    rateLimit: { windowMs: 60_000, standardMax: 3, computeMax: 2 },
    nowMs: () => monoMs,
    wallClockMs: () => wallMs,
  });

  // Health reports authConfigured + acuityAuthEnabled
  const health = await (await fetch(`${baseUrl}/agent/v1/health`)).json();
  assert.equal(health.authConfigured, true);
  assert.equal(health.acuityAuthEnabled, true);
  assert.equal(
    health.oauthProtectedResourceMetadata,
    'https://myaeon.acuity.institute/.well-known/oauth-protected-resource/agent/mcp',
  );

  // Missing token -> 401 with RFC 9728 WWW-Authenticate (no invalid_token error)
  const missing = await fetch(`${baseUrl}/agent/mcp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
  });
  assert.equal(missing.status, 401);
  const missingChallenge = missing.headers.get('www-authenticate');
  assert.match(missingChallenge, /Bearer realm="myaeon-mcp"/);
  assert.match(missingChallenge, /resource_metadata="https:\/\/myaeon\.acuity\.institute\/\.well-known\/oauth-protected-resource\/agent\/mcp"/);
  assert.doesNotMatch(missingChallenge, /error="invalid_token"/);

  // Invalid token -> 401 with error="invalid_token"
  const rejected = await fetch(`${baseUrl}/agent/v1/locations?q=London`, {
    headers: { Authorization: 'Bearer bad-token' },
  });
  assert.equal(rejected.status, 401);
  assert.match(rejected.headers.get('www-authenticate'), /error="invalid_token"/);
  assert.equal(receivedCalls.length, 1);
  assert.equal(receivedCalls[0].auth, 'Bearer svc-mcp-token');
  assert.equal(receivedCalls[0].body.resource, 'https://myaeon.acuity.institute/agent/mcp');

  // Valid OAuth token via Bearer on /agent/mcp
  const mcpOk = await fetch(`${baseUrl}/agent/mcp`, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer oauth-user-1',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
  });
  assert.equal(mcpOk.status, 200);
  const mcpBody = await mcpOk.json();
  assert.ok(Array.isArray(mcpBody.result.tools));
  assert.equal(receivedCalls.length, 2);

  // Second request with same OAuth token hits cache (no extra validator call)
  const loc1 = await fetch(`${baseUrl}/agent/v1/locations?q=London`, {
    headers: { Authorization: 'Bearer oauth-user-1' },
  });
  assert.equal(loc1.status, 200);
  assert.equal(receivedCalls.length, 2);

  // Member acy_ key via x-api-key header shares sub=user_abc rate limit bucket!
  const loc2 = await fetch(`${baseUrl}/agent/v1/locations?q=Paris`, {
    headers: { 'x-api-key': 'acy_member_key_1' },
  });
  assert.equal(loc2.status, 200);
  assert.equal(receivedCalls.length, 3);

  const loc3 = await fetch(`${baseUrl}/agent/v1/locations?q=Rome`, {
    headers: { Authorization: 'Bearer acy_member_key_1' },
  });
  assert.equal(loc3.status, 200);
  assert.equal(receivedCalls.length, 3); // cached

  // 4th standard request for sub=user_abc hits rate limit (standardMax=3)
  const throttled = await fetch(`${baseUrl}/agent/v1/locations?q=Berlin`, {
    headers: { Authorization: 'Bearer oauth-user-1' },
  });
  assert.equal(throttled.status, 429);

  // Different Acuity sub (user_xyz) still has its own budget
  const otherUser = await fetch(`${baseUrl}/agent/v1/locations?q=Berlin`, {
    headers: { 'x-api-key': 'acy_user_2' },
  });
  assert.equal(otherUser.status, 200);

  // Short-exp OAuth token caches only until exp (5s), not full 60s
  const short1 = await fetch(`${baseUrl}/agent/v1/locations?q=York`, {
    headers: { Authorization: 'Bearer oauth-short-exp' },
  });
  assert.equal(short1.status, 200);
  const callsAfterShort1 = receivedCalls.length;
  monoMs += 6000;
  wallMs += 6000;
  const short2 = await fetch(`${baseUrl}/agent/v1/locations?q=York`, {
    headers: { Authorization: 'Bearer oauth-short-exp' },
  });
  assert.equal(short2.status, 200);
  assert.equal(receivedCalls.length, callsAfterShort1 + 1);

  // Static MYAEON_AGENT_API_KEYS fallback works via Bearer and x-api-key without hitting validator
  const callsBeforeStatic = receivedCalls.length;
  const staticBearer = await fetch(`${baseUrl}/agent/v1/locations?q=Bath`, {
    headers: { Authorization: 'Bearer static-fallback-key' },
  });
  assert.equal(staticBearer.status, 200);
  const staticHeader = await fetch(`${baseUrl}/agent/v1/locations?q=Bath`, {
    headers: { 'x-api-key': 'static-fallback-key' },
  });
  assert.equal(staticHeader.status, 200);
  assert.equal(receivedCalls.length, callsBeforeStatic);
});

test('validator 5xx, timeout, and network errors fail closed with 503 and are not cached', async (t) => {
  let mode = '500';
  let attempts = 0;

  const { baseUrl } = await startAgentServer(t, {
    apiKeys: [],
    authValidateUrl: 'https://auth.example.test/internal/apikeys/validate',
    authValidateAuth: 'Bearer svc-token',
    authValidateTimeout: 0.5,
    validatorFetch: async (_url, init) => {
      attempts += 1;
      if (mode === '500') {
        return new Response('boom', { status: 500 });
      }
      if (mode === 'timeout') {
        return new Promise((_resolve, reject) => {
          init.signal.addEventListener('abort', () => {
            const err = new Error('aborted');
            err.name = 'AbortError';
            reject(err);
          });
        });
      }
      return new Response(JSON.stringify({ active: true, kind: 'apikey', sub: 'user_recovered' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });

  const r500 = await fetch(`${baseUrl}/agent/v1/locations?q=London`, {
    headers: { Authorization: 'Bearer acy_retry_me' },
  });
  assert.equal(r500.status, 503);
  assert.equal(r500.headers.get('retry-after'), '5');

  mode = 'timeout';
  const rTimeout = await fetch(`${baseUrl}/agent/v1/locations?q=London`, {
    headers: { Authorization: 'Bearer acy_retry_me' },
  });
  assert.equal(rTimeout.status, 503);
  assert.equal(rTimeout.headers.get('retry-after'), '5');

  // Recovers immediately because 503 errors are never cached
  mode = 'ok';
  const rOk = await fetch(`${baseUrl}/agent/v1/locations?q=London`, {
    headers: { Authorization: 'Bearer acy_retry_me' },
  });
  assert.equal(rOk.status, 200);
  assert.equal(attempts, 3);
});

test('neither static keys nor Acuity.Auth configured fails closed with 503 and health reflects authConfigured: false', async (t) => {
  const { baseUrl } = await startAgentServer(t, {
    apiKeys: [],
    authValidateUrl: '',
    authValidateAuth: '',
  });

  const health = await (await fetch(`${baseUrl}/agent/v1/health`)).json();
  assert.equal(health.authConfigured, false);
  assert.equal(health.acuityAuthEnabled, false);

  const res = await fetch(`${baseUrl}/agent/mcp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer anything' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
  });
  assert.equal(res.status, 503);
});
