import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createAgentApi } from '../server/agent-api.mjs';
import { createAstrologyService } from '../server/astrology.mjs';
import {
  findDejaVuFontFiles,
  pngRendererAvailable,
  renderSvgToPng,
  resolvePngWidth,
  PNG_DEFAULT_WIDTH,
} from '../server/svg-png.mjs';
import { detailedSkyAt } from '../server/sky.mjs';
import { buildSkySnapshotSvg } from '../server/sky-svg.mjs';
import { localWorkerFixture } from './fixtures/kerykeion.mjs';

const execFileAsync = promisify(execFile);
const TEST_KEY = 'png-test-api-key-0123456789abcdef';
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function pngSize(buffer) {
  assert.ok(buffer.subarray(0, 8).equals(PNG_MAGIC), 'PNG magic bytes');
  assert.equal(buffer.subarray(12, 16).toString('ascii'), 'IHDR');
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

async function startServer(t, options = {}) {
  const astrology = createAstrologyService({ enabled: true, worker: async (job) => localWorkerFixture(job) });
  const api = createAgentApi({
    astrology,
    apiKeys: [TEST_KEY],
    publicOrigin: 'https://myaeon.acuity.institute',
    publicSky: options.publicSky,
    corsOrigins: options.corsOrigins,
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
  return { baseUrl: 'http://127.0.0.1:' + server.address().port };
}

async function mcpCall(baseUrl, name, args) {
  const res = await fetch(baseUrl + '/agent/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + TEST_KEY },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
  });
  return { status: res.status, body: await res.json() };
}

test('resolvePngWidth bounds width/scale and rejects invalid values', () => {
  assert.equal(resolvePngWidth({}), PNG_DEFAULT_WIDTH);
  assert.equal(resolvePngWidth({ width: '600' }), 600);
  assert.equal(resolvePngWidth({ scale: '1' }), 500);
  assert.equal(resolvePngWidth({ scale: '4' }), 2000);
  assert.equal(resolvePngWidth({ scale: '0.5' }), 250);
  for (const bad of [{ width: '249' }, { width: '2001' }, { width: 'abc' }, { width: '500.5' }, { width: '-5' },
    { scale: '0.1' }, { scale: '5' }, { scale: 'x' }, { width: '800', scale: '2' }]) {
    assert.throws(() => resolvePngWidth(bad), (e) => e.status === 400, JSON.stringify(bad));
  }
});

test('renderSvgToPng rasterises dark and light wheels with DejaVu glyph fonts available', async () => {
  assert.equal(await pngRendererAvailable(), true);
  assert.ok(findDejaVuFontFiles().length > 0, 'DejaVu fonts (fonts-dejavu-core) should be installed for glyph rendering');
  const sky = detailedSkyAt(new Date('2026-12-21T12:00:00Z'));
  for (const theme of ['dark', 'light']) {
    const svg = buildSkySnapshotSvg(sky, { theme, date: '2026-12-21', timeBasis: 'london-noon' });
    const png = await renderSvgToPng(svg, { width: 1000 });
    const size = pngSize(png.buffer);
    assert.equal(size.width, 1000);
    assert.equal(size.height, 1096);
    assert.equal(png.width, 1000);
  }
});

test('GET /agent/v1/sky/snapshot.png serves PNG in dark & light themes with SVG-matching headers', async (t) => {
  const { baseUrl } = await startServer(t, { corsOrigins: ['https://chat.example'] });

  const preflight = await fetch(baseUrl + '/agent/v1/sky/snapshot.png', { method: 'OPTIONS', headers: { Origin: 'https://chat.example' } });
  assert.equal(preflight.status, 204);

  const dark = await fetch(baseUrl + '/agent/v1/sky/snapshot.png?date=2026-12-21');
  assert.equal(dark.status, 200);
  assert.equal(dark.headers.get('content-type'), 'image/png');
  assert.equal(dark.headers.get('cache-control'), 'public, max-age=300');
  assert.equal(dark.headers.get('x-content-type-options'), 'nosniff');
  const darkBuf = Buffer.from(await dark.arrayBuffer());
  assert.equal(Number(dark.headers.get('content-length')), darkBuf.length);
  assert.deepEqual(pngSize(darkBuf), { width: 1000, height: 1096 });

  const light = await fetch(baseUrl + '/agent/v1/sky/snapshot.png?date=2026-12-21&theme=light&planet=mars');
  assert.equal(light.status, 200);
  const lightBuf = Buffer.from(await light.arrayBuffer());
  pngSize(lightBuf);
  assert.ok(!lightBuf.equals(darkBuf));

  const scaled = await fetch(baseUrl + '/agent/v1/sky/snapshot.png?date=2026-12-21&scale=1');
  assert.deepEqual(pngSize(Buffer.from(await scaled.arrayBuffer())), { width: 500, height: 548 });
  const sized = await fetch(baseUrl + '/agent/v1/sky/snapshot.png?date=2026-12-21&width=640');
  assert.equal(pngSize(Buffer.from(await sized.arrayBuffer())).width, 640);

  const head = await fetch(baseUrl + '/agent/v1/sky/snapshot.png?date=2026-12-21', { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(head.headers.get('content-type'), 'image/png');
  assert.equal(Number(head.headers.get('content-length')), darkBuf.length);
  assert.equal((await head.arrayBuffer()).byteLength, 0);

  const live = await fetch(baseUrl + '/agent/v1/sky/snapshot.png');
  assert.equal(live.status, 200);
  assert.equal(live.headers.get('cache-control'), 'no-store');

  const post = await fetch(baseUrl + '/agent/v1/sky/snapshot.png', { method: 'POST' });
  assert.equal(post.status, 405);
  assert.match(post.headers.get('allow'), /GET, HEAD, OPTIONS/);
});

test('GET /agent/v1/sky/snapshot.png validates inputs and honours private sky auth', async (t) => {
  const { baseUrl } = await startServer(t);
  for (const q of ['width=100', 'width=5000', 'width=abc', 'scale=9', 'width=800&scale=2',
    'date=2026-12-21&at=2026-12-21T12:00:00Z', 'date=not-a-date', 'planet=nope']) {
    const res = await fetch(baseUrl + '/agent/v1/sky/snapshot.png?' + q);
    assert.equal(res.status, 400, q);
    assert.match(res.headers.get('content-type'), /application\/json/);
  }
  const privateSky = await startServer(t, { publicSky: false });
  assert.equal((await fetch(privateSky.baseUrl + '/agent/v1/sky/snapshot.png')).status, 401);
  assert.equal((await fetch(privateSky.baseUrl + '/agent/v1/sky/snapshot.png', {
    headers: { Authorization: 'Bearer ' + TEST_KEY },
  })).status, 200);
});

test('health and /agent/v1/sky advertise the PNG snapshot endpoint', async (t) => {
  const { baseUrl } = await startServer(t);
  const health = await (await fetch(baseUrl + '/agent/v1/health')).json();
  assert.equal(health.skySnapshotEndpoint, '/agent/v1/sky/snapshot.svg');
  assert.equal(health.skySnapshotPngEndpoint, '/agent/v1/sky/snapshot.png');
  assert.equal(health.pngSnapshotsEnabled, true);

  const sky = await (await fetch(baseUrl + '/agent/v1/sky?date=2026-12-21&planet=venus')).json();
  assert.equal(sky.snapshotSvgUrl, 'https://myaeon.acuity.institute/agent/v1/sky/snapshot.svg?date=2026-12-21&planet=venus');
  assert.equal(sky.snapshotPngUrl, 'https://myaeon.acuity.institute/agent/v1/sky/snapshot.png?date=2026-12-21&planet=venus');
});

test('MCP get_sky returns a PNG image block only when includePng is true', async (t) => {
  const { baseUrl } = await startServer(t);
  const plain = await mcpCall(baseUrl, 'get_sky', { date: '2026-12-21' });
  assert.equal(plain.body.result.content.length, 1);
  assert.equal(plain.body.result.content[0].type, 'text');
  assert.match(plain.body.result.structuredContent.snapshotPngUrl, /snapshot\.png\?date=2026-12-21/);

  const withPng = await mcpCall(baseUrl, 'get_sky', { date: '2026-12-21', includePng: true, theme: 'light', pngWidth: 500 });
  const content = withPng.body.result.content;
  assert.equal(content.length, 2);
  assert.equal(content[1].type, 'image');
  assert.equal(content[1].mimeType, 'image/png');
  assert.deepEqual(pngSize(Buffer.from(content[1].data, 'base64')), { width: 500, height: 548 });

  const bad = await mcpCall(baseUrl, 'get_sky', { includePng: true, pngWidth: 9999 });
  assert.equal(bad.body.result.isError, true);
});

test('myaeon-cli snapshot --format png writes a PNG file', async (t) => {
  const { baseUrl } = await startServer(t);
  const dir = mkdtempSync(path.join(tmpdir(), 'myaeon-png-'));
  const out = path.join(dir, 'sky.png');
  await execFileAsync(process.execPath, ['skills/myaeon/scripts/myaeon-cli.mjs', 'snapshot', '--base-url', baseUrl,
    '--date', '2026-12-21', '--format', 'png', '--width', '500', '--out', out]);
  assert.deepEqual(pngSize(readFileSync(out)), { width: 500, height: 548 });
  const svgOut = path.join(dir, 'sky.svg');
  await execFileAsync(process.execPath, ['skills/myaeon/scripts/myaeon-cli.mjs', 'snapshot', '--base-url', baseUrl,
    '--date', '2026-12-21', '--out', svgOut]);
  assert.ok(readFileSync(svgOut, 'utf8').startsWith('<svg '));
});
