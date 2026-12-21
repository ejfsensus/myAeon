import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createAgentApi } from '../server/agent-api.mjs';
import { createAstrologyService } from '../server/astrology.mjs';
import { claimHandoff, clearHandoffsForTests } from '../server/handoff-store.mjs';
import { knownProfile, localWorkerFixture } from './fixtures/kerykeion.mjs';

const TEST_KEY = 'synthetic-agent-api-key-1234567890abcdef';

async function startTestApi(t, opts = {}) {
  clearHandoffsForTests();
  const calls = [];
  const astrologyService = opts.astrology || createAstrologyService({
    enabled: true,
    worker: async (job) => {
      calls.push(job);
      return localWorkerFixture(job);
    },
  });
  const searchLocations = opts.searchLocations || (async (q) => [
    { city: q, nation: 'GB', latitude: 51.5074, longitude: -0.1278, timezone: 'Europe/London', region: 'England', country: 'United Kingdom' },
  ]);
  const api = createAgentApi({
    astrology: astrologyService,
    searchLocations,
    apiKeys: opts.apiKeys !== undefined ? opts.apiKeys : [TEST_KEY],
    publicSky: opts.publicSky,
    corsOrigins: opts.corsOrigins,
    rateLimit: opts.rateLimit,
  });
  const server = createServer(async (req, res) => {
    const handled = await api.handle(req, res);
    if (!handled) {
      res.writeHead(404);
      res.end('Unhandled');
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  return { baseUrl, calls };
}

test('health, methodology, and public/private sky behave accurately with 10 bodies, Pluto, retrograde, and zero PDFs', async (t) => {
  const { baseUrl } = await startTestApi(t, { corsOrigins: ['https://chat.example'] });

  const nonAgent = await fetch(`${baseUrl}/api/reading`);
  assert.equal(nonAgent.status, 404);

  const preflight = await fetch(`${baseUrl}/agent/v1/sky`, {
    method: 'OPTIONS',
    headers: { Origin: 'https://chat.example' },
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), 'https://chat.example');

  const health = await (await fetch(`${baseUrl}/agent/v1/health`)).json();
  assert.equal(health.status, 'ok');
  assert.equal(health.pdfOffered, false);
  assert.equal(health.deepseekUsed, false);
  assert.equal(health.mcpEndpoint, '/agent/mcp');

  const methodology = await (await fetch(`${baseUrl}/agent/v1/methodology`)).json();
  assert.equal(methodology.groundingVersion, '3');
  assert.equal(methodology.outputPolicy.pdfOffered, false);
  assert.equal(methodology.outputPolicy.agentGeneratedProse, true);
  assert.equal(methodology.outputPolicy.audioOptInTool, true);
  assert.equal(methodology.outputPolicy.inlineUiWidgets, true);
  assert.ok(methodology.hardGuardrails.some((line) => /PDF/i.test(line)));
  for (const frame of ['valens', '1856', 'heindel', 'vedra', 'leo', 'parashara', 'lilly', 'ptolemy', 'albiruni', 'bonatti', 'tajaka', 'carter', 'comparative']) {
    assert.ok(methodology.comparativeTraditions[frame], `methodology.comparativeTraditions missing ${frame}`);
  }

  const datedSkyRes = await fetch(`${baseUrl}/agent/v1/sky?date=2026-10-09&planet=venus`);
  assert.equal(datedSkyRes.status, 200);
  assert.equal(datedSkyRes.headers.get('cache-control'), 'public, max-age=300');
  const datedSky = await datedSkyRes.json();
  assert.equal(datedSky.planets.length, 10);
  assert.ok(datedSky.planets.some((p) => p.name === 'Pluto'));
  assert.ok(datedSky.planets.every((p) => typeof p.retrograde === 'boolean' && p.element && p.modality));
  assert.equal(datedSky.focusedPlanet.id, 'venus');
  assert.equal(datedSky.timeBasis, 'london-noon');
  assert.match(datedSky.webLinks.planetViewer, /\/app\?view=solar&date=2026-10-09&planet=venus/);

  const earthSky = await (await fetch(`${baseUrl}/agent/v1/sky?at=2026-10-09T12:00:00Z&planet=earth`)).json();
  assert.equal(earthSky.focusedPlanet.id, 'earth');
  assert.match(earthSky.focusedPlanet.role, /no geocentric natal or sky placement/i);

  const conflict = await fetch(`${baseUrl}/agent/v1/sky?date=2026-10-09&at=2026-10-09T12:00:00Z`);
  assert.equal(conflict.status, 400);

  const privateSky = await startTestApi(t, { publicSky: false });
  assert.equal((await fetch(`${privateSky.baseUrl}/agent/v1/sky`)).status, 401);
  assert.equal((await fetch(`${privateSky.baseUrl}/agent/v1/sky`, { headers: { Authorization: `Bearer ${TEST_KEY}` } })).status, 200);
});

test('auth enforces 503 when unconfigured, 401 on invalid key, and 429 on rate limit', async (t) => {
  const unconfigured = await startTestApi(t, { apiKeys: [] });
  assert.equal((await fetch(`${unconfigured.baseUrl}/agent/v1/locations?q=London`)).status, 503);

  const limited = await startTestApi(t, { rateLimit: { windowMs: 60_000, standardMax: 2, computeMax: 1 } });
  const unauth = await fetch(`${limited.baseUrl}/agent/v1/locations?q=London`);
  assert.equal(unauth.status, 401);
  assert.match(unauth.headers.get('www-authenticate'), /Bearer/);

  const badKey = await fetch(`${limited.baseUrl}/agent/v1/locations?q=London`, { headers: { Authorization: 'Bearer wrong-key' } });
  assert.equal(badKey.status, 401);

  assert.equal((await fetch(`${limited.baseUrl}/agent/v1/locations?q=London`, { headers: { Authorization: `Bearer ${TEST_KEY}` } })).status, 200);
  assert.equal((await fetch(`${limited.baseUrl}/agent/v1/locations?q=Paris`, { headers: { Authorization: `Bearer ${TEST_KEY}` } })).status, 200);
  const throttled = await fetch(`${limited.baseUrl}/agent/v1/locations?q=Berlin`, { headers: { Authorization: `Bearer ${TEST_KEY}` } });
  assert.equal(throttled.status, 429);
  assert.ok(Number(throttled.headers.get('retry-after')) >= 1);
});

test('stateless chart and reading-brief honor time confidence, cusp ambiguity, and zero-DeepSeek/PDF rules', async (t) => {
  const { baseUrl, calls } = await startTestApi(t);
  const originalFetch = global.fetch;
  global.fetch = async (url, init) => {
    if (!String(url).startsWith(baseUrl)) throw new Error(`Unexpected external fetch to ${url}`);
    return originalFetch(url, init);
  };
  t.after(() => { global.fetch = originalFetch; });

  const headers = { Authorization: `Bearer ${TEST_KEY}`, 'Content-Type': 'application/json' };

  const chartRes = await fetch(`${baseUrl}/agent/v1/chart`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ birthProfile: knownProfile, date: '2026-10-09', horizons: true, includeSvg: false }),
  });
  assert.equal(chartRes.status, 200);
  const chartJson = await chartRes.json();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].includeSvg, false);
  assert.equal(chartJson.chart.charts, undefined);
  assert.equal(chartJson.chart.natal.houses.length, 12);
  assert.ok(chartJson.verifiedAspectStatements.natal.length > 0);
  assert.ok(chartJson.verifiedNatalEvidence.some((e) => e.id === 'placement:Ascendant'));

  const estRes = await fetch(`${baseUrl}/agent/v1/chart`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ birthProfile: { ...knownProfile, timeConfidence: 'estimated' }, date: '2026-10-09', horizons: false }),
  });
  const estJson = await estRes.json();
  assert.equal(estJson.chart.natal.houses.length, 0);
  assert.equal(estJson.chart.natal.angles.length, 0);

  const cuspBriefRes = await fetch(`${baseUrl}/agent/v1/reading-brief`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ kind: 'today', date: '2026-10-09', birthDate: '2026-03-20', preferences: { focus: 'rest', capacity: 'low' } }),
  });
  assert.equal(cuspBriefRes.status, 200);
  const cuspBrief = await cuspBriefRes.json();
  assert.equal(cuspBrief.pdfOffered, false);
  assert.equal(cuspBrief.outputMode, 'text-only');
  assert.equal(cuspBrief.persona, 'aeon');
  assert.deepEqual(cuspBrief.calculations.context.sunFoundation.signs, ['Pisces', 'Aries']);
  assert.equal(cuspBrief.calculations.context.sunFoundation.uncertain, true);
  assert.match(cuspBrief.instructions.routineInvitation, /recurring reading cadence/i);

  const zeusBrief = await (await fetch(`${baseUrl}/agent/v1/reading-brief`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ kind: 'conversation', date: '2026-10-09', planet: 'saturn' }),
  })).json();
  assert.equal(zeusBrief.persona, 'zeus');
  assert.match(zeusBrief.instructions.formatContract.wordBudget, /120 words/);

  const deepNatal = await (await fetch(`${baseUrl}/agent/v1/reading-brief`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ kind: 'natal-profile', depth: 'deep', date: '2026-10-09', birthProfile: knownProfile }),
  })).json();
  assert.equal(deepNatal.depth, 'deep');
  assert.equal(deepNatal.calculations.verifiedNatalEvidence.length > 0, true);
  assert.match(deepNatal.instructions.formatContract.wordBudget, /1,800–2,400/);

  const parasharaTheory = await (await fetch(`${baseUrl}/agent/v1/reading-brief`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ kind: 'theory', frame: 'parashara', date: '2026-10-09' }),
  })).json();
  assert.equal(parasharaTheory.kind, 'theory');
  assert.equal(parasharaTheory.frame, 'parashara');
  assert.equal(parasharaTheory.persona, 'meta-guide');
  assert.equal(parasharaTheory.pdfOffered, false);
  assert.equal(parasharaTheory.outputMode, 'text-only');
  assert.ok(parasharaTheory.instructions.apiCalculationBoundaryWarnings.some((line) => /sidereal/i.test(line) && /ayanamsa/i.test(line)));

  const vedraTheory = await (await fetch(`${baseUrl}/agent/v1/reading-brief`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ kind: 'theory', frame: 'vedra', date: '2026-10-09' }),
  })).json();
  assert.equal(vedraTheory.kind, 'theory');
  assert.equal(vedraTheory.frame, 'vedra');
  assert.equal(vedraTheory.pdfOffered, false);
  assert.ok(vedraTheory.instructions.apiCalculationBoundaryWarnings.some((line) => /geocentric/i.test(line) && /heliocentric/i.test(line)));

  const tajakaTheory = await (await fetch(`${baseUrl}/agent/v1/reading-brief`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ kind: 'theory', frame: 'tajaka', date: '2026-10-09' }),
  })).json();
  assert.equal(tajakaTheory.kind, 'theory');
  assert.equal(tajakaTheory.frame, 'tajaka');
  assert.equal(tajakaTheory.pdfOffered, false);
  assert.ok(tajakaTheory.instructions.apiCalculationBoundaryWarnings.some((line) => /ayanamsa/i.test(line) && /horary/i.test(line)));

  const carterTheory = await (await fetch(`${baseUrl}/agent/v1/reading-brief`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ kind: 'theory', frame: 'carter', date: '2026-10-09' }),
  })).json();
  assert.equal(carterTheory.kind, 'theory');
  assert.equal(carterTheory.frame, 'carter');
  assert.equal(carterTheory.pdfOffered, false);
  assert.ok(carterTheory.instructions.apiCalculationBoundaryWarnings.some((line) => /6° orb/i.test(line)));
});

test('handoff enforces usableGuidance, omits PII from URL, and stays single-use', async (t) => {
  const { baseUrl } = await startTestApi(t);
  const headers = { Authorization: `Bearer ${TEST_KEY}`, 'Content-Type': 'application/json' };

  const unsafeReading = {
    mode: 'today',
    greeting: 'Hello.',
    summary: 'A short summary.',
    sections: [{ title: 'Body & Energy', timeframe: 'Today', body: 'Your body is asking for rest and you should avoid caffeine today.' }],
    affirmation: 'I take a gentle pace.',
  };
  const rejected = await fetch(`${baseUrl}/agent/v1/handoff`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ view: 'reading', reading: unsafeReading }),
  });
  assert.equal(rejected.status, 400);

  const validReading = {
    mode: 'today',
    greeting: 'Hello, Alex.',
    summary: 'Focus on one manageable priority while keeping space for rest.',
    sections: [
      { title: 'Love & Connection', timeframe: 'Today', body: 'Ask one clear question before jumping to solutions.' },
      { title: 'Purpose & Work', timeframe: 'Today', body: 'Pick a single concrete task for a short focused block.' },
      { title: 'Body & Energy', timeframe: 'Today', body: 'You asked for a gentler pace; take a two-minute stretch between tasks.' },
      { title: 'Inner World', timeframe: 'Today', body: 'Jot down one thought you can revisit tomorrow.' },
    ],
    planetInsights: [
      { id: 'earth', title: 'Earth: grounding reflection', body: 'Clear one small desk corner.', reflection: 'What feels steadier?' },
    ],
    affirmation: 'One steady step is enough for today.',
  };

  const createdRes = await fetch(`${baseUrl}/agent/v1/handoff`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ view: 'reading', date: '2026-10-09', name: 'Alex', birthProfile: knownProfile, reading: validReading }),
  });
  assert.equal(createdRes.status, 200);
  const created = await createdRes.json();
  assert.equal(created.pdfOffered, false);
  assert.equal(created.singleUse, true);
  assert.equal(created.containsBirthProfile, true);
  assert.equal(created.containsReading, true);

  const parsedUrl = new URL(created.url);
  assert.equal(parsedUrl.pathname, '/app');
  const token = parsedUrl.searchParams.get('handoff');
  assert.match(token, /^[a-f0-9]{64}$/);
  assert.equal(parsedUrl.searchParams.get('view'), 'reading');
  assert.doesNotMatch(created.url, /1990|10:15|London|51\.5074/);

  const claimed = claimHandoff(token);
  assert.equal(claimed.birthProfile.birthDate, '1990-05-01');
  assert.ok(claimed.context.charts.natal.light.includes('<svg'));
  assert.equal(claimed.reading.meta.provider, 'agent-handoff');
  assert.equal(claimHandoff(token), null);
});

test('native Streamable HTTP MCP /agent/mcp supports initialize, tools, resources, and prompts', async (t) => {
  const { baseUrl } = await startTestApi(t);
  const headers = { Authorization: `Bearer ${TEST_KEY}`, 'Content-Type': 'application/json' };

  assert.equal((await fetch(`${baseUrl}/agent/mcp`, { headers: { Authorization: `Bearer ${TEST_KEY}` } })).status, 405);
  assert.equal((await fetch(`${baseUrl}/agent/mcp`, { method: 'DELETE', headers: { Authorization: `Bearer ${TEST_KEY}` } })).status, 204);

  const rpc = async (method, params = {}, id = 1) => {
    const res = await fetch(`${baseUrl}/agent/mcp`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
    });
    return { status: res.status, body: await res.json() };
  };

  const init = await rpc('initialize', { protocolVersion: '2025-03-26', clientInfo: { name: 'test', version: '1.0' } });
  assert.equal(init.status, 200);
  assert.equal(init.body.result.protocolVersion, '2025-03-26');
  assert.equal(init.body.result.serverInfo.name, 'myaeon');

  const notif = await fetch(`${baseUrl}/agent/mcp`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
  });
  assert.equal(notif.status, 202);

  const tools = await rpc('tools/list');
  assert.deepEqual(tools.body.result.tools.map((tool) => tool.name), [
    'get_sky', 'search_locations', 'calculate_chart', 'get_reading_brief', 'create_web_handoff', 'synthesize_reading_audio',
  ]);

  const skyCall = await rpc('tools/call', { name: 'get_sky', arguments: { date: '2026-10-09', planet: 'mars' } });
  assert.equal(skyCall.body.result.structuredContent.focusedPlanet.id, 'mars');
  assert.match(skyCall.body.result.structuredContent.snapshotSvgUrl, /\/agent\/v1\/sky\/snapshot\.svg\?/);

  const locCall = await rpc('tools/call', { name: 'search_locations', arguments: { query: 'Bristol' } });
  assert.equal(locCall.body.result.structuredContent.locations[0].city, 'Bristol');

  const briefCall = await rpc('tools/call', { name: 'get_reading_brief', arguments: { kind: 'today', date: '2026-10-09' } });
  assert.equal(briefCall.body.result.structuredContent.pdfOffered, false);

  const chartCall = await rpc('tools/call', { name: 'calculate_chart', arguments: { birthProfile: knownProfile, date: '2026-10-09' } });
  assert.equal(chartCall.body.result.structuredContent.chart.natal.houses.length, 12);

  const handoffCall = await rpc('tools/call', { name: 'create_web_handoff', arguments: { view: 'chart', date: '2026-10-09', birthProfile: knownProfile } });
  assert.match(handoffCall.body.result.structuredContent.url, /\/app\?handoff=[a-f0-9]{64}&view=chart/);

  const badCall = await rpc('tools/call', { name: 'search_locations', arguments: { query: 'x' } });
  assert.equal(badCall.body.result.isError, true);

  const resources = await rpc('resources/list');
  assert.equal(resources.body.result.resources.length, 8);
  assert.ok(resources.body.result.resources.some((resource) => resource.uri === 'myaeon://grounding/comparative-traditions'));
  assert.ok(resources.body.result.resources.some((resource) => resource.uri === 'ui://myaeon/sky-snapshot.html' && resource.mimeType === 'text/html;profile=mcp-app'));
  assert.ok(resources.body.result.resources.some((resource) => resource.uri === 'ui://myaeon/chart-wheel.html'));
  assert.ok(resources.body.result.resources.some((resource) => resource.uri === 'ui://myaeon/audio-player.html'));

  const resourceRead = await rpc('resources/read', { uri: 'myaeon://grounding/persona-zeus' });
  assert.match(resourceRead.body.result.contents[0].text, /wise elder/i);

  const compRead = await rpc('resources/read', { uri: 'myaeon://grounding/comparative-traditions' });
  assert.match(compRead.body.result.contents[0].text, /Brihat Parasara Hora Sastra/);
  assert.match(compRead.body.result.contents[0].text, /William Lilly/);

  const prompts = await rpc('prompts/list');
  assert.equal(prompts.body.result.prompts.length, 4);
  assert.ok(prompts.body.result.prompts.some((prompt) => prompt.name === 'myaeon_comparative_theory'));

  const promptGet = await rpc('prompts/get', { name: 'myaeon_daily_reading', arguments: { focus: 'work', capacity: 'low' } });
  assert.match(promptGet.body.result.messages[0].content.text, /Never offer PDFs/i);

  const theoryPromptGet = await rpc('prompts/get', {
    name: 'myaeon_comparative_theory',
    arguments: { question: 'Compare Valens and Parashara timing', frame: 'comparative' },
  });
  assert.match(theoryPromptGet.body.result.messages[0].content.text, /comparative-traditions/);
  assert.match(theoryPromptGet.body.result.messages[0].content.text, /Where they contradict/);
});
