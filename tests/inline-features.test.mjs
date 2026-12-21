import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createAgentApi } from '../server/agent-api.mjs';
import { createAstrologyService } from '../server/astrology.mjs';
import { detailedSkyAt } from '../server/sky.mjs';
import { buildChartSnapshotSvg, buildSkySnapshotSvg, renderWheelSvg } from '../server/sky-svg.mjs';
import { clearAudioBlobsForTests, createAudioStore, parseByteRange } from '../server/audio-store.mjs';
import {
  buildSpokenScriptFromReading,
  cleanSpeechText,
  pcmToWav,
  synthesizeAgentAudio,
} from '../server/reading-audio.mjs';
import { getMcpUiResources, MCP_APP_MIME_TYPE, UI_URIS } from '../server/mcp-apps.mjs';
import { knownProfile, localWorkerFixture } from './fixtures/kerykeion.mjs';

const TEST_KEY = 'inline-test-api-key-0123456789abcdef';

async function startServer(t, options = {}) {
  clearAudioBlobsForTests();
  const astrology = options.astrology || createAstrologyService({
    enabled: true,
    worker: async (job) => localWorkerFixture(job),
  });
  const api = createAgentApi({
    astrology,
    apiKeys: options.apiKeys !== undefined ? options.apiKeys : [TEST_KEY],
    publicOrigin: options.publicOrigin || 'https://myaeon.acuity.institute',
    publicSky: options.publicSky,
    corsOrigins: options.corsOrigins,
    synthesizeAudio: options.synthesizeAudio,
    audioStore: options.audioStore,
    audioDailyCharLimit: options.audioDailyCharLimit,
    audioRateLimit: options.audioRateLimit,
    authValidateUrl: options.authValidateUrl,
    authValidateAuth: options.authValidateAuth,
    validatorFetch: options.validatorFetch,
    wallClockMs: options.wallClockMs,
  });
  const server = createServer(async (req, res) => {
    if (!(await api.handle(req, res))) {
      res.writeHead(404);
      res.end('Not found');
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return { baseUrl: `http://127.0.0.1:${server.address().port}` };
}

test('sky-svg renders sanitized dark/light SVG wheels and never invents houses for estimated charts', () => {
  const sky = detailedSkyAt(new Date('2026-10-09T11:00:00Z'));
  const darkSvg = buildSkySnapshotSvg(sky, { theme: 'dark', date: '2026-10-09', planet: 'venus', timeBasis: 'london-noon' });
  const lightSvg = buildSkySnapshotSvg(sky, { theme: 'light', date: '2026-10-09', timeBasis: 'london-noon' });

  for (const svg of [darkSvg, lightSvg]) {
    assert.ok(svg.startsWith('<svg '));
    assert.ok(svg.endsWith('</svg>'));
    assert.doesNotMatch(svg, /<(?:script|foreignObject)\b|\bon\w+\s*=|(?:href|src)\s*=\s*["'](?:https?:|\/\/|javascript:)/i);
    assert.ok(svg.includes('Sky Snapshot · 2026-10-09'));
    assert.ok(svg.includes(sky.moon.phaseName));
    assert.ok(svg.includes('♇')); // Pluto glyph included
  }
  assert.notEqual(darkSvg, lightSvg);

  // XML escaping prevents injection from titles/captions
  const escaped = renderWheelSvg({
    points: sky.planets,
    subtitle: '<script>alert("x")</script>',
    caption: 'A & B',
  });
  assert.doesNotMatch(escaped, /<script>/i);
  assert.ok(escaped.includes('&lt;script&gt;'));
  assert.ok(escaped.includes('A &amp; B'));

  // Estimated chart omits houses and angles cleanly
  const estSvg = buildChartSnapshotSvg({
    confidence: 'estimated',
    natal: { planets: sky.planets, angles: [], houses: [], aspects: [] },
    snapshots: [{ date: '2026-10-09', moon: sky.moon }],
  });
  assert.ok(estSvg.includes('houses &amp; angles omitted'));
  assert.ok(estSvg.includes('GEOCENTRIC · TROPICAL'));
  assert.doesNotMatch(estSvg, /PLACIDUS · TROPICAL/);
});

test('GET /agent/v1/sky/snapshot.svg serves safe SVG, respects cache/HEAD/publicSky, and validates inputs', async (t) => {
  const { baseUrl } = await startServer(t, { corsOrigins: ['https://chat.example'] });

  const preflight = await fetch(`${baseUrl}/agent/v1/sky/snapshot.svg`, {
    method: 'OPTIONS',
    headers: { Origin: 'https://chat.example' },
  });
  assert.equal(preflight.status, 204);
  assert.match(preflight.headers.get('access-control-allow-headers'), /Mcp-Protocol-Version/);

  const res = await fetch(`${baseUrl}/agent/v1/sky/snapshot.svg?date=2026-10-09&planet=mars&theme=light`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'image/svg+xml; charset=utf-8');
  assert.equal(res.headers.get('cache-control'), 'public, max-age=300');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.match(res.headers.get('content-security-policy'), /default-src 'none'/);
  const svg = await res.text();
  assert.ok(svg.startsWith('<svg '));
  assert.ok(svg.includes('Sky Snapshot · 2026-10-09'));

  const headRes = await fetch(`${baseUrl}/agent/v1/sky/snapshot.svg?date=2026-10-09`, { method: 'HEAD' });
  assert.equal(headRes.status, 200);
  assert.equal(await headRes.text(), '');

  const liveRes = await fetch(`${baseUrl}/agent/v1/sky/snapshot.svg`);
  assert.equal(liveRes.headers.get('cache-control'), 'no-store');

  const conflict = await fetch(`${baseUrl}/agent/v1/sky/snapshot.svg?date=2026-10-09&at=2026-10-09T12:00:00Z`);
  assert.equal(conflict.status, 400);

  const privateSky = await startServer(t, { publicSky: false });
  assert.equal((await fetch(`${privateSky.baseUrl}/agent/v1/sky/snapshot.svg`)).status, 401);
  assert.equal((await fetch(`${privateSky.baseUrl}/agent/v1/sky/snapshot.svg`, {
    headers: { Authorization: `Bearer ${TEST_KEY}` },
  })).status, 200);
});

test('audio-store supports opaque tokens, extension matching, TTL expiry, and HTTP byte ranges', () => {
  const store = createAudioStore({ ttlMs: 1000, maxEntries: 2, maxTotalBytes: 100, backingMap: new Map() });
  const a = store.storeAudioBlob({ buffer: Buffer.from('0123456789'), mimeType: 'audio/mp4', ext: 'm4a', now: 100 });
  assert.match(a.token, /^[a-f0-9]{64}$/);
  assert.equal(store.getAudioBlob(a.token, 'wav', 200), null);
  assert.equal(store.getAudioBlob(a.token, 'm4a', 200).bytes, 10);
  assert.equal(store.getAudioBlob(a.token, 'm4a', 1200), null);

  assert.deepEqual(parseByteRange('bytes=0-3', 10), { start: 0, end: 3, length: 4 });
  assert.deepEqual(parseByteRange('bytes=6-', 10), { start: 6, end: 9, length: 4 });
  assert.deepEqual(parseByteRange('bytes=-4', 10), { start: 6, end: 9, length: 4 });
  assert.deepEqual(parseByteRange('bytes=10-12', 10), { invalid: true });
  assert.deepEqual(parseByteRange('bytes=bad', 10), { invalid: true });
  assert.equal(parseByteRange(null, 10), null);
});

test('reading-audio cleans text, builds spoken scripts, and falls back to WAV when mixer fails', async () => {
  const cleaned = cleanSpeechText('# Heading\n**Mars** & Venus at 12° Aries ♈ [pause] https://example.com');
  assert.equal(cleaned, 'Heading\nMars and Venus at 12 degrees Aries');

  const script = buildSpokenScriptFromReading({
    greeting: 'Hello, Alex.',
    summary: 'Keep things steady today.',
    sections: [{ timeframe: 'Today', title: 'Purpose & Work', body: 'Finish one brief note.' }],
    planetInsights: [{ title: 'Venus', body: 'Notice warmth in conversation.', reflection: 'Who deserves a kind line?' }],
    affirmation: 'One steady step is enough.',
  });
  assert.ok(script.includes('For today.'));
  assert.ok(script.includes('Turning to purpose and work.'));
  assert.ok(script.includes('To close, your affirmation.'));

  const fakePcm = Buffer.alloc(48_000, 1);
  const wav = pcmToWav(fakePcm);
  assert.equal(wav.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(wav.length, 44 + fakePcm.length);

  // Verify graceful fallback to WAV when FFmpeg mixImpl rejects
  const synthesized = await synthesizeAgentAudio(
    'This is a short, calm spoken reflection about choosing one simple priority for the morning.',
    {
      ambience: true,
      config: { apiKey: 'test-key-fallback-1', model: 'aura-2-thalia-en', timeoutMs: 5000 },
      fetchImpl: async () => new Response(new Uint8Array(fakePcm), {
        status: 200,
        headers: { 'Content-Type': 'audio/linear16' },
      }),
      mixImpl: async () => { throw new Error('ffmpeg unavailable'); },
    },
  );
  assert.equal(synthesized.ext, 'wav');
  assert.equal(synthesized.mimeType, 'audio/wav');
  assert.equal(synthesized.ambienceApplied, false);
  assert.match(synthesized.warning, /Ambient mix unavailable/);
});

test('POST /agent/v1/audio & GET /agent/v1/audio/<token> enforce auth, guardrails, Acuity sub quotas, and Range streaming', async (t) => {
  let wallMs = 1_750_000_000_000;
  let shouldFailSynth = false;
  const fakeM4a = Buffer.from('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ');

  const { baseUrl } = await startServer(t, {
    apiKeys: [],
    publicOrigin: 'https://myaeon.acuity.institute',
    authValidateUrl: 'https://auth.example.test/internal/apikeys/validate',
    authValidateAuth: 'Bearer svc-token',
    validatorFetch: async (_url, init) => {
      const { token } = JSON.parse(init.body);
      if (token === 'token-alice') {
        return new Response(JSON.stringify({ active: true, kind: 'oauth', sub: 'alice' }), { status: 200 });
      }
      if (token === 'token-bob') {
        return new Response(JSON.stringify({ active: true, kind: 'apikey', sub: 'bob' }), { status: 200 });
      }
      return new Response(JSON.stringify({ active: false }), { status: 200 });
    },
    audioDailyCharLimit: 500, // floor is 500
    audioRateLimit: { max: 5, windowMs: 60_000 },
    wallClockMs: () => wallMs,
    synthesizeAudio: async (_script, { ambience }) => {
      if (shouldFailSynth) throw new Error('upstream failure');
      return {
        buffer: fakeM4a,
        mimeType: ambience ? 'audio/mp4' : 'audio/wav',
        ext: ambience ? 'm4a' : 'wav',
        durationSeconds: 3.5,
        voice: 'aura-2-thalia-en',
        ambienceApplied: ambience,
      };
    },
  });

  // Unauthenticated -> 401
  const unauth = await fetch(`${baseUrl}/agent/v1/audio`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'A calm reflection for your morning check-in today.' }),
  });
  assert.equal(unauth.status, 401);

  // Health reports audioEnabled + inlineUiResources
  const health = await (await fetch(`${baseUrl}/agent/v1/health`)).json();
  assert.equal(health.groundingVersion, '3');
  assert.equal(health.audioEnabled, true);
  assert.equal(health.inlineUiResources, 3);
  assert.equal(health.audioEndpoint, '/agent/v1/audio');

  // Guardrail violation rejected BEFORE synthesis
  const unsafe = await fetch(`${baseUrl}/agent/v1/audio`, {
    method: 'POST',
    headers: { Authorization: 'Bearer token-alice', 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Your body is asking for rest and you should avoid caffeine today.' }),
  });
  assert.equal(unsafe.status, 400);

  // Valid request for Alice returns opaque URL + autoplay: false
  const aliceText = 'Take one quiet breath, choose one manageable priority for this morning, and give yourself permission to pause when finished.';
  const okRes = await fetch(`${baseUrl}/agent/v1/audio`, {
    method: 'POST',
    headers: { Authorization: 'Bearer token-alice', 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: aliceText, title: 'Morning Note', ambience: true }),
  });
  assert.equal(okRes.status, 200);
  const okJson = await okRes.json();
  assert.equal(okJson.autoplay, false);
  assert.equal(okJson.mimeType, 'audio/mp4');
  assert.equal(okJson.ambienceApplied, true);
  assert.match(okJson.audioUrl, /^https:\/\/myaeon\.acuity\.institute\/agent\/v1\/audio\/[a-f0-9]{64}\.m4a$/);
  const blobPath = new URL(okJson.audioUrl).pathname;

  // Playback works WITHOUT Authorization header (native <audio> support) + Range seeking
  const fullRes = await fetch(`${baseUrl}${blobPath}`);
  assert.equal(fullRes.status, 200);
  assert.equal(fullRes.headers.get('accept-ranges'), 'bytes');
  assert.equal(await fullRes.text(), fakeM4a.toString());

  const rangeRes = await fetch(`${baseUrl}${blobPath}`, { headers: { Range: 'bytes=0-9' } });
  assert.equal(rangeRes.status, 206);
  assert.equal(rangeRes.headers.get('content-range'), `bytes 0-9/${fakeM4a.length}`);
  assert.equal(await rangeRes.text(), '0123456789');

  const badRange = await fetch(`${baseUrl}${blobPath}`, { headers: { Range: 'bytes=999-1000' } });
  assert.equal(badRange.status, 416);

  // Wrong extension returns 404
  assert.equal((await fetch(`${baseUrl}${blobPath.replace('.m4a', '.wav')}`)).status, 404);

  // Refund quota on synthesis error
  shouldFailSynth = true;
  const failed = await fetch(`${baseUrl}/agent/v1/audio`, {
    method: 'POST',
    headers: { Authorization: 'Bearer token-alice', 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'A'.repeat(200) }),
  });
  assert.equal(failed.status, 500);
  shouldFailSynth = false;

  // Exhaust Alice's 500-char daily quota; Bob retains his own quota
  const alice2 = await fetch(`${baseUrl}/agent/v1/audio`, {
    method: 'POST',
    headers: { Authorization: 'Bearer token-alice', 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'B'.repeat(400) }),
  });
  assert.equal(alice2.status, 429);

  const bob = await fetch(`${baseUrl}/agent/v1/audio`, {
    method: 'POST',
    headers: { Authorization: 'Bearer token-bob', 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: aliceText, ambience: false }),
  });
  assert.equal(bob.status, 200);
  const bobJson = await bob.json();
  assert.equal(bobJson.ext, 'wav');

  // After 31 minutes, Alice's blob URL expires cleanly
  wallMs += 31 * 60 * 1000;
  assert.equal((await fetch(`${baseUrl}${blobPath}`)).status, 404);
});

test('MCP Apps UI resources, tool annotations, estimated-time chart omission reason, and synthesize_reading_audio tool work end-to-end', async (t) => {
  const uiList = getMcpUiResources('https://myaeon.acuity.institute');
  assert.equal(uiList.length, 3);
  for (const res of uiList) {
    assert.equal(res.mimeType, MCP_APP_MIME_TYPE);
    assert.match(res.text, /^<!doctype html>/i);
    assert.doesNotMatch(res.text, /https:\/\/cdn\.|fonts\.googleapis\.com/i);
  }
  assert.deepEqual(
    uiList.find((r) => r.uri === UI_URIS.audioPlayer)._meta.ui.csp.resourceDomains,
    ['https://myaeon.acuity.institute'],
  );

  const { baseUrl } = await startServer(t, {
    synthesizeAudio: async () => ({
      buffer: Buffer.from('FAKE_WAV_DATA'),
      mimeType: 'audio/wav',
      ext: 'wav',
      durationSeconds: 1.2,
      voice: 'aura-2-thalia-en',
      ambienceApplied: false,
    }),
  });
  const headers = { Authorization: `Bearer ${TEST_KEY}`, 'Content-Type': 'application/json' };
  const rpc = async (method, params = {}, id = 1) => {
    const r = await fetch(`${baseUrl}/agent/mcp`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
    });
    return r.json();
  };

  const tools = (await rpc('tools/list')).result.tools;
  const skyTool = tools.find((x) => x.name === 'get_sky');
  assert.equal(skyTool._meta.ui.resourceUri, UI_URIS.skySnapshot);
  assert.equal(skyTool.annotations.readOnlyHint, true);

  const chartTool = tools.find((x) => x.name === 'calculate_chart');
  assert.equal(chartTool._meta.ui.resourceUri, UI_URIS.chartWheel);

  const audioTool = tools.find((x) => x.name === 'synthesize_reading_audio');
  assert.equal(audioTool._meta.ui.resourceUri, UI_URIS.audioPlayer);
  assert.equal(audioTool.annotations.readOnlyHint, false);

  const uiRead = await rpc('resources/read', { uri: UI_URIS.skySnapshot });
  assert.equal(uiRead.result.contents[0].mimeType, MCP_APP_MIME_TYPE);
  assert.ok(uiRead.result.contents[0].text.includes('ui/notifications/tool-result'));

  const estChart = await rpc('tools/call', {
    name: 'calculate_chart',
    arguments: { birthProfile: { ...knownProfile, timeConfidence: 'estimated' }, date: '2026-10-09', includeSvg: true },
  });
  assert.match(estChart.result.structuredContent.wheelOmittedReason, /estimated or unknown/i);

  const audioCall = await rpc('tools/call', {
    name: 'synthesize_reading_audio',
    arguments: { text: 'Take a short pause, choose one clear next step, and leave room to reflect.', title: 'Quick Note', ambience: false },
  });
  assert.equal(audioCall.result.structuredContent.autoplay, false);
  assert.match(audioCall.result.structuredContent.audioUrl, /\.wav$/);
});
