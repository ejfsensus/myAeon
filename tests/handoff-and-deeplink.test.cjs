const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const { create, act } = require('react-test-renderer');
const { test } = require('node:test');
const assert = require('node:assert/strict');

for (const extension of ['.ts', '.tsx']) {
  require.extensions[extension] = (module, filename) => {
    const source = fs.readFileSync(filename, 'utf8');
    module._compile(ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    }).outputText, filename);
  };
}

const load = Module._load;
const mocked = new Set([
  'WelcomeScreen', 'Modal', 'AppHeader', 'ControlPanel', 'ReadingPanel',
  'PlanetTooltip', 'PlanetInfoBar', 'HowItWorksModal', 'AeonPreloader',
  'QuickTour', 'MobileBottomActions', 'MobileReadingDrawer', 'MobileReadingView',
  'SceneViewControls', 'BirthChartView',
]);
const audio = { stream: { stop() {} }, pause() {} };

Module._load = function (request, parent, isMain) {
  if (request === 'next/dynamic') return () => (props) => React.createElement('dynamic-ui', props);
  if (request === '@/components/ui/useReadingAudio') return { useReadingAudio: () => audio };
  if (request.startsWith('@/')) {
    const name = request.split('/').at(-1);
    if (name === 'BirthDetailsForm') {
      return {
        ...load.call(this, path.resolve(__dirname, '../src', request.slice(2)), parent, isMain),
        __esModule: true,
        default: (props) => React.createElement('mock-BirthDetailsForm', props),
      };
    }
    if (mocked.has(name)) {
      return { __esModule: true, default: (props) => React.createElement(`mock-${name}`, props, props.children) };
    }
    request = path.resolve(__dirname, '../src', request.slice(2));
  }
  return load.call(this, request, parent, isMain);
};

const Home = require('../src/app/Home.tsx').default;
const { parseAppLaunchParams, clearClaimCacheForTests } = require('../src/lib/appLaunch.ts');
const claimRoute = require('../src/app/api/handoff/claim/route.ts');
Module._load = load;

test('parseAppLaunchParams whitelists safe deep-link params and ignores birth PII', () => {
  const token = 'a'.repeat(64);
  const parsed = parseAppLaunchParams({
    view: 'solar',
    date: '2026-12-16',
    planet: 'VENUS',
    flat: '1',
    mode: 'full',
    focus: 'work',
    capacity: 'low',
    handoff: token,
    birthDate: '1990-05-01',
    birthTime: '10:15',
    lat: '51.5074',
  }, '2026-12-15');

  assert.deepEqual(parsed, {
    view: 'solar',
    date: '2026-12-16',
    planet: 'venus',
    flat: true,
    mode: 'full',
    focus: 'work',
    capacity: 'low',
    handoff: token,
  });

  const invalid = parseAppLaunchParams({
    view: 'admin',
    date: '2026-02-30',
    planet: 'pluto',
    handoff: 'not-hex',
  }, '2026-12-15');
  assert.deepEqual(invalid, { date: '2026-12-15' });
});

test('Home initializes solar, reading, and zeus views cleanly from non-PII deep links', () => {
  global.window = {
    localStorage: { getItem: () => 'seen', setItem() {} },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  };
  global.document = {
    documentElement: { dataset: {}, style: { setProperty() {} } },
    body: { dataset: {} },
    querySelector: () => null,
  };
  global.fetch = () => Promise.resolve({ ok: true, json: async () => ({ enabled: true, usage: null }) });

  let tree;
  act(() => {
    tree = create(React.createElement(Home, {
      initialDate: '2026-12-16',
      initialLaunch: { view: 'solar', date: '2026-12-16', planet: 'venus', flat: true },
    }));
  });
  try {
    assert.equal(tree.root.findAllByType('mock-WelcomeScreen').length, 0);
    assert.equal(tree.root.findByType('h2').children.join(''), 'Venus');
    const scene = tree.root.findAllByType('dynamic-ui').find((node) => 'snapshot' in node.props);
    assert.equal(scene.props.flat, true);
  } finally {
    act(() => tree.unmount());
  }

  act(() => {
    tree = create(React.createElement(Home, {
      initialDate: '2026-12-16',
      initialLaunch: { view: 'zeus', date: '2026-12-16', planet: 'saturn' },
    }));
  });
  try {
    const voice = tree.root.findAllByType('dynamic-ui').find((node) => node.props.onStart).props;
    assert.equal(voice.open, true);
    assert.equal(voice.source, 'solar');
    assert.equal(voice.selectedPlanet, 'saturn');
  } finally {
    act(() => tree.unmount());
  }
});

test('Home strips handoff URL, deduplicates StrictMode claim, hydrates reading/chart, and omits PDF export', async () => {
  clearClaimCacheForTests();
  const token = 'b'.repeat(64);
  const replaced = [];
  global.window = {
    localStorage: { getItem: () => 'seen', setItem() {} },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    history: { replaceState: (...args) => replaced.push(args) },
  };
  global.document = {
    documentElement: { dataset: {}, style: { setProperty() {} } },
    body: { dataset: {} },
    querySelector: () => null,
  };

  let claimCalls = 0;
  const claimedPayload = {
    view: 'reading',
    date: '2026-12-16',
    profileId: 'p'.repeat(48),
    birthProfile: {
      birthDate: '1990-05-01',
      birthTime: '10:15',
      timeConfidence: 'known',
      location: { city: 'London', nation: 'GB', latitude: 51.5074, longitude: -0.1278, timezone: 'Europe/London' },
      confirmed: true,
      providerConsent: true,
    },
    context: {
      id: 'c'.repeat(48),
      profileId: 'p'.repeat(48),
      serverOwned: true,
      source: 'Kerykeion',
      settings: { zodiac: 'Tropical', frame: 'Apparent Geocentric', houses: 'Placidus', apiVersion: 'v6' },
      computedAt: '2026-12-16T12:00:00Z',
      selectedDate: '2026-12-16',
      targetTimezone: 'Europe/London',
      confidence: 'known',
      limitations: [],
      usage: null,
      natal: { planets: [{ name: 'Sun', longitude: 40, sign: 'Taurus', degree: 10 }], angles: [], houses: [], aspects: [], at: '1990-05-01T09:15:00Z', source: 'Kerykeion' },
      snapshots: [],
    },
    reading: {
      mode: 'today',
      sunSign: { id: 'taurus', name: 'Taurus', symbol: '♉' },
      greeting: 'Hello.',
      summary: 'A grounded day.',
      sections: [{ title: 'Purpose & Work', timeframe: 'Today', body: 'Start with one task.' }],
      affirmation: 'One steady step.',
      meta: { provider: 'agent-handoff', readingDate: '2026-12-16' },
    },
  };

  global.fetch = (url, options) => {
    if (String(url) === '/api/handoff/claim') {
      claimCalls += 1;
      assert.equal(JSON.parse(options.body).token, token);
      return Promise.resolve({ ok: true, json: async () => claimedPayload });
    }
    return Promise.resolve({ ok: true, json: async () => ({ enabled: true, usage: null }) });
  };

  let tree1;
  let tree2;
  await act(async () => {
    tree1 = create(React.createElement(Home, { initialDate: '2026-12-16', initialLaunch: { view: 'reading', handoff: token } }));
    tree2 = create(React.createElement(Home, { initialDate: '2026-12-16', initialLaunch: { view: 'reading', handoff: token } }));
    await Promise.resolve();
    await Promise.resolve();
  });

  assert.equal(claimCalls, 1);
  assert.deepEqual(replaced[0], [null, '', '/app']);
  const readingPanel = tree1.root.findByType('mock-ReadingPanel').props;
  assert.equal(readingPanel.reading.summary, 'A grounded day.');
  assert.equal(readingPanel.onDownloadPdf, undefined);

  act(() => {
    tree1.unmount();
    tree2.unmount();
  });
});

test('POST /api/handoff/claim enforces same-origin, single-use, and imports browser-owned profile and context', async (t) => {
  const prevSecret = process.env.ASTROLOGY_SESSION_SECRET;
  process.env.ASTROLOGY_SESSION_SECRET = 'synthetic-handoff-claim-secret-at-least-32-chars';
  t.after(() => {
    if (prevSecret === undefined) delete process.env.ASTROLOGY_SESSION_SECRET;
    else process.env.ASTROLOGY_SESSION_SECRET = prevSecret;
  });

  const { createHandoff, clearHandoffsForTests } = await import('../server/handoff-store.mjs');
  const { astrology } = await import('../server/astrology.mjs');
  const { userIdentity } = await import('../server/astrology-quota.mjs');
  const { knownProfile, localWorkerFixture } = await import('./fixtures/kerykeion.mjs');
  clearHandoffsForTests();

  const statelessContext = {
    id: '0'.repeat(48),
    serverOwned: false,
    source: 'Kerykeion',
    settings: { zodiac: 'Tropical', frame: 'Apparent Geocentric', houses: 'Placidus', apiVersion: 'v6' },
    computedAt: '2026-12-16T12:00:00Z',
    selectedDate: '2026-12-16',
    targetTimezone: 'Europe/London',
    confidence: 'known',
    limitations: [],
    usage: null,
    natal: localWorkerFixture({ confidence: 'known', subject: { ...knownProfile.location, year: 1990, month: 5, day: 1, hour: 10, minute: 15 }, targets: [] }).natal,
    snapshots: [],
  };

  const { token } = createHandoff({
    view: 'chart',
    date: '2026-12-16',
    birthProfile: knownProfile,
    context: statelessContext,
  });

  const crossOrigin = await claimRoute.POST(new Request('http://localhost/api/handoff/claim', {
    method: 'POST',
    headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  }));
  assert.equal(crossOrigin.status, 403);

  const valid = await claimRoute.POST(new Request('http://localhost/api/handoff/claim', {
    method: 'POST',
    headers: { Origin: 'http://localhost', 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  }));
  assert.equal(valid.status, 200);
  const cookie = valid.headers.get('set-cookie');
  assert.match(cookie, /aeon-astrology-user=/);
  const body = await valid.json();
  assert.equal(body.view, 'chart');
  assert.equal(body.context.serverOwned, true);
  const ownerId = userIdentity(cookie).id;
  assert.equal(astrology.resolveContext(ownerId, body.context.id).profileId, body.profileId);

  const replay = await claimRoute.POST(new Request('http://localhost/api/handoff/claim', {
    method: 'POST',
    headers: { Origin: 'http://localhost', 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  }));
  assert.equal(replay.status, 410);
});
