/**
 * Self-contained MCP Apps (text/html;profile=mcp-app) inline UI widgets for myAeon.
 * - Zero external network, CDN, or font requests (CSP-safe).
 * - Strict DOM APIs (textContent / createElementNS) to prevent XSS from tool payloads.
 * - Speaks both MCP Apps postMessage protocol (ui/initialize, ui/notifications/tool-result)
 *   and OpenAI Apps SDK globals (window.openai.toolOutput / openai:set_globals).
 */

export const MCP_APP_MIME_TYPE = 'text/html;profile=mcp-app';

export const UI_URIS = Object.freeze({
  skySnapshot: 'ui://myaeon/sky-snapshot.html',
  chartWheel: 'ui://myaeon/chart-wheel.html',
  audioPlayer: 'ui://myaeon/audio-player.html',
});

const BASE_CSS = `
:root {
  color-scheme: dark light;
  --bg: #0b1121;
  --surface: #121b31;
  --surface-2: #192440;
  --border: rgba(197, 155, 72, 0.28);
  --border-subtle: rgba(255, 255, 255, 0.1);
  --text: #eef2f7;
  --muted: #9aa8c0;
  --gold: #dfb863;
  --gold-strong: #c59b48;
  --cyan: #7feaff;
  --hard: #d79772;
  --soft: #69c6db;
  --badge-bg: #10192e;
  --radius: 14px;
}
:root[data-theme="light"] {
  --bg: #f6f2ea;
  --surface: #fffdf8;
  --surface-2: #efe8d8;
  --border: rgba(164, 124, 45, 0.34);
  --border-subtle: rgba(24, 33, 51, 0.12);
  --text: #182133;
  --muted: #5a667a;
  --gold: #8c651c;
  --gold-strong: #a47c2d;
  --cyan: #167a90;
  --hard: #b85d32;
  --soft: #1f8297;
  --badge-bg: #fffdf8;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  padding: 12px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  background: var(--bg);
  color: var(--text);
  line-height: 1.45;
  font-size: 13px;
}
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 14px;
  max-width: 680px;
  margin: 0 auto;
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 10px;
}
.eyebrow {
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--gold);
  font-weight: 600;
}
.title {
  font-size: 16px;
  font-weight: 650;
  margin: 2px 0 0;
}
.sub {
  font-size: 11.5px;
  color: var(--muted);
  margin-top: 2px;
}
.actions {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
  flex-wrap: wrap;
}
button, .btn-link {
  appearance: none;
  border: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--text);
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
button:hover, .btn-link:hover { border-color: var(--gold); }
button.active {
  background: var(--gold-strong);
  color: #101422;
  border-color: var(--gold-strong);
}
.grid {
  display: grid;
  grid-template-columns: minmax(220px, 310px) 1fr;
  gap: 14px;
  align-items: start;
}
@media (max-width: 560px) {
  .grid { grid-template-columns: 1fr; }
}
.wheel-wrap { width: 100%; }
.wheel-wrap svg { width: 100%; height: auto; display: block; }
.point-btn { cursor: pointer; outline: none; }
.point-btn:focus circle.badge { stroke: var(--cyan); stroke-width: 2.2; }
.inspector {
  background: var(--surface-2);
  border: 1px solid var(--border-subtle);
  border-radius: 12px;
  padding: 11px;
}
.inspector h3 {
  margin: 0 0 4px;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.pill-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin: 6px 0;
}
.pill {
  font-size: 10.5px;
  padding: 2px 7px;
  border-radius: 999px;
  border: 1px solid var(--border-subtle);
  color: var(--muted);
  background: var(--badge-bg);
}
.pill.retro { color: var(--hard); border-color: rgba(215,151,114,0.45); }
.pill.dignity { color: var(--gold); border-color: var(--border); }
.list {
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 4px;
}
.list li {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  padding: 4px 7px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.14);
}
:root[data-theme="light"] .list li { background: rgba(24, 33, 51, 0.05); }
.list li.clickable { cursor: pointer; }
.list li.clickable:hover { outline: 1px solid var(--border); }
.list li.selected { outline: 1px solid var(--gold); }
.muted { color: var(--muted); }
.note {
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--border-subtle);
  font-size: 11.5px;
  color: var(--muted);
}
.waiting {
  text-align: center;
  padding: 26px 12px;
  color: var(--muted);
}
.player-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 12px 0 8px;
}
.play-btn {
  width: 42px;
  height: 42px;
  padding: 0;
  justify-content: center;
  font-size: 15px;
  background: var(--gold-strong);
  color: #101422;
  border-color: var(--gold-strong);
  flex-shrink: 0;
}
.scrubber {
  flex: 1;
  accent-color: var(--gold-strong);
  cursor: pointer;
}
.time {
  font-variant-numeric: tabular-nums;
  font-size: 11.5px;
  color: var(--muted);
  min-width: 72px;
  text-align: right;
}
.transcript {
  margin-top: 10px;
  padding: 10px;
  border-radius: 10px;
  border: 1px solid var(--border-subtle);
  background: var(--surface-2);
  max-height: 180px;
  overflow-y: auto;
  white-space: pre-wrap;
  font-size: 12px;
}
.error {
  color: var(--hard);
  margin-top: 8px;
  font-size: 12px;
}
`;

const BRIDGE_JS = `
const SIGNS = [
  ['Aries','♈'],['Taurus','♉'],['Gemini','♊'],['Cancer','♋'],
  ['Leo','♌'],['Virgo','♍'],['Libra','♎'],['Scorpio','♏'],
  ['Sagittarius','♐'],['Capricorn','♑'],['Aquarius','♒'],['Pisces','♓']
];
const GLYPHS = {
  Sun:'☉',Moon:'☽',Mercury:'☿',Venus:'♀',Mars:'♂',
  Jupiter:'♃',Saturn:'♄',Uranus:'♅',Neptune:'♆',Pluto:'♇',
  Ascendant:'AC',Medium_Coeli:'MC',Descendant:'DC',Imum_Coeli:'IC'
};
const SVG_NS = 'http://www.w3.org/2000/svg';
function el(tag, attrs, text) {
  const node = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}
function svgEl(tag, attrs, text) {
  const node = document.createElementNS(SVG_NS, tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}
function norm(d) { return ((Number(d) % 360) + 360) % 360; }
function polar(lon, r, asc) {
  const a = ((180 - lon + (asc || 0)) * Math.PI) / 180;
  return { x: 250 + Math.cos(a) * r, y: 250 - Math.sin(a) * r };
}
function notifySize() {
  try {
    const h = Math.ceil(document.documentElement.scrollHeight);
    window.parent.postMessage({
      jsonrpc: '2.0',
      method: 'ui/notifications/size-changed',
      params: { height: h }
    }, '*');
  } catch {}
}
function bindThemeToggle(btn) {
  let theme = 'dark';
  try {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) theme = 'light';
  } catch {}
  document.documentElement.dataset.theme = theme;
  const sync = () => { if (btn) btn.textContent = theme === 'dark' ? 'Light' : 'Dark'; };
  sync();
  if (btn) btn.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    sync();
    if (window.__lastRender) window.__lastRender();
  });
  return () => theme;
}
function drawWheel(container, opts) {
  container.textContent = '';
  const points = (opts.points || []).filter(p => p && Number.isFinite(Number(p.longitude)));
  const transits = (opts.transits || []).filter(p => p && Number.isFinite(Number(p.longitude)));
  const houses = Array.isArray(opts.houses) && opts.houses.length === 12 ? opts.houses : [];
  const asc = houses.length === 12 ? norm(houses[0].longitude) : 0;
  const selected = String(opts.selected || '');
  const onSelect = opts.onSelect || (() => {});
  const svg = svgEl('svg', { viewBox: '0 0 500 500', role: 'group', 'aria-label': opts.label || 'Astrological wheel' });
  svg.appendChild(svgEl('circle', { cx: 250, cy: 250, r: 234, fill: 'var(--bg)', stroke: 'var(--gold-strong)', 'stroke-width': 1.5 }));
  svg.appendChild(svgEl('circle', { cx: 250, cy: 250, r: 204, fill: 'none', stroke: 'var(--gold-strong)', 'stroke-opacity': 0.42 }));
  svg.appendChild(svgEl('circle', { cx: 250, cy: 250, r: 186, fill: 'none', stroke: 'var(--gold-strong)', 'stroke-opacity': 0.45 }));
  svg.appendChild(svgEl('circle', { cx: 250, cy: 250, r: 102, fill: 'none', stroke: 'var(--gold-strong)', 'stroke-opacity': 0.25 }));
  svg.appendChild(svgEl('circle', { cx: 250, cy: 250, r: 50, fill: 'var(--surface)', stroke: 'var(--gold-strong)', 'stroke-opacity': 0.35 }));
  for (let i = 0; i < 12; i++) {
    const a = polar(i * 30, 186, asc), b = polar(i * 30, 234, asc), t = polar(i * 30 + 15, 219, asc);
    svg.appendChild(svgEl('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: 'var(--gold-strong)', 'stroke-opacity': 0.5 }));
    const lbl = svgEl('text', { x: t.x, y: t.y, 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: 'var(--gold)', 'font-size': 18 }, SIGNS[i][1]);
    lbl.appendChild(svgEl('title', null, SIGNS[i][0]));
    svg.appendChild(lbl);
  }
  for (let i = 0; i < houses.length; i++) {
    const cusp = norm(houses[i].longitude), next = norm(houses[(i + 1) % 12].longitude);
    const mid = cusp + (((next - cusp) + 360) % 360) / 2;
    const a = polar(cusp, 50, asc), b = polar(cusp, 186, asc), t = polar(mid, 68, asc);
    svg.appendChild(svgEl('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: 'var(--cyan)', 'stroke-opacity': i % 3 === 0 ? 0.65 : 0.26, 'stroke-width': i % 3 === 0 ? 1.3 : 0.8 }));
    svg.appendChild(svgEl('text', { x: t.x, y: t.y, 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: 'var(--muted)', 'font-size': 10 }, String(i + 1)));
  }
  const byName = new Map(points.map(p => [p.name, p]));
  const trByName = new Map(transits.map(p => [p.name, p]));
  for (const asp of (opts.aspects || []).slice(0, 32)) {
    const fName = asp.first || asp.natal, sName = asp.second || asp.transit;
    const fp = byName.get(fName), sp = asp.transit ? trByName.get(sName) : byName.get(sName);
    if (!fp || !sp) continue;
    const active = !selected || fName === selected || sName === selected;
    const type = String(asp.aspect || '').toLowerCase();
    const color = type === 'square' || type === 'opposition' ? 'var(--hard)' : type === 'conjunction' ? 'var(--gold)' : 'var(--soft)';
    const p1 = polar(fp.longitude, 102, asc), p2 = polar(sp.longitude, 102, asc);
    const line = svgEl('line', {
      x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, stroke: color,
      'stroke-opacity': selected ? (active ? 0.9 : 0.1) : 0.34,
      'stroke-width': selected && active ? 1.7 : 1.05
    });
    line.appendChild(svgEl('title', null, fName + ' ' + type + ' ' + sName + ' (' + Number(asp.orb || 0).toFixed(2) + '°)'));
    svg.appendChild(line);
  }
  const sorted = [...points].sort((a, b) => norm(a.longitude) - norm(b.longitude));
  const placed = [];
  for (const pt of sorted) {
    const lon = norm(pt.longitude);
    const coll = placed.filter(prev => Math.abs(((lon - prev.lon + 540) % 360) - 180) < 11).length;
    const r = 156 - (coll % 3) * 24;
    const pos = polar(lon, r, asc);
    placed.push({ ...pt, lon, r, ...pos });
  }
  for (const pt of placed) {
    const isSel = pt.name === selected;
    const g = svgEl('g', {
      class: 'point-btn', role: 'button', tabindex: 0,
      'aria-label': pt.name + ', ' + (pt.sign || '') + ' ' + (norm(pt.longitude) % 30).toFixed(1) + ' degrees' + (pt.retrograde ? ', retrograde' : ''),
      'aria-pressed': isSel ? 'true' : 'false'
    });
    g.addEventListener('click', () => onSelect(pt.name));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(pt.name); } });
    const a = polar(pt.lon, 186, asc), b = polar(pt.lon, pt.r + 14, asc);
    g.appendChild(svgEl('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: isSel ? 'var(--cyan)' : 'var(--gold-strong)', 'stroke-opacity': isSel ? 0.9 : 0.4 }));
    g.appendChild(svgEl('circle', { class: 'badge', cx: pt.x, cy: pt.y, r: isSel ? 15.5 : 13.5, fill: isSel ? 'var(--gold-strong)' : 'var(--badge-bg)', stroke: isSel ? 'var(--cyan)' : 'var(--gold-strong)', 'stroke-width': isSel ? 1.8 : 1.15 }));
    const txt = GLYPHS[pt.name] || pt.name.slice(0, 2);
    g.appendChild(svgEl('text', { x: pt.x, y: pt.y + 0.5, 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: isSel ? '#101422' : 'var(--text)', 'font-size': txt.length > 1 ? 8.5 : 13, 'font-weight': isSel ? 700 : 500 }, txt));
    if (pt.retrograde) {
      g.appendChild(svgEl('text', { x: pt.x + 12, y: pt.y - 9, 'text-anchor': 'middle', fill: 'var(--hard)', 'font-size': 8.5, 'font-weight': 700 }, 'R'));
    }
    svg.appendChild(g);
  }
  for (const tr of transits) {
    const pos = polar(norm(tr.longitude), 195, asc);
    const tg = svgEl('g');
    tg.appendChild(svgEl('title', null, 'Transit ' + tr.name + ': ' + (tr.sign || '') + ' ' + (norm(tr.longitude) % 30).toFixed(1) + '°'));
    tg.appendChild(svgEl('circle', { cx: pos.x, cy: pos.y, r: 6.5, fill: 'var(--bg)', stroke: 'var(--cyan)', 'stroke-width': 1 }));
    tg.appendChild(svgEl('text', { x: pos.x, y: pos.y + 0.5, 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: 'var(--cyan)', 'font-size': 7 }, GLYPHS[tr.name] || tr.name.slice(0, 2)));
    svg.appendChild(tg);
  }
  svg.appendChild(svgEl('text', { x: 250, y: 247, 'text-anchor': 'middle', fill: 'var(--gold)', 'font-size': 13, 'font-family': 'Georgia, serif' }, 'myAeon'));
  svg.appendChild(svgEl('text', { x: 250, y: 263, 'text-anchor': 'middle', fill: 'var(--muted)', 'font-size': 7 }, houses.length === 12 ? 'PLACIDUS · TROPICAL' : 'GEOCENTRIC · TROPICAL'));
  container.appendChild(svg);
}
function connectHost(onPayload) {
  function extract(msg) {
    if (!msg || typeof msg !== 'object') return null;
    if (msg.method === 'ui/notifications/tool-result' && msg.params) {
      if (msg.params.structuredContent) return msg.params.structuredContent;
      if (Array.isArray(msg.params.content)) {
        const t = msg.params.content.find(c => c && c.type === 'text' && typeof c.text === 'string');
        if (t) try { return JSON.parse(t.text); } catch {}
      }
      return msg.params;
    }
    if (msg.type === 'openai:set_globals' && msg.globals && msg.globals.toolOutput) return msg.globals.toolOutput;
    if (msg.structuredContent) return msg.structuredContent;
    return null;
  }
  window.addEventListener('message', (event) => {
    const data = extract(event.data);
    if (data) { onPayload(data); notifySize(); }
  });
  try {
    if (window.openai && window.openai.toolOutput) {
      onPayload(window.openai.toolOutput);
      notifySize();
    }
  } catch {}
  try {
    window.parent.postMessage({
      jsonrpc: '2.0',
      id: 1,
      method: 'ui/initialize',
      params: {
        appInfo: { name: 'myaeon-widget', version: '1.0.0' },
        appCapabilities: {},
        protocolVersion: '2025-11-21'
      }
    }, '*');
  } catch {}
}
`;

function wrapHtml(title, bodyHtml, scriptJs) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data: https:; media-src https: http://127.0.0.1:* http://localhost:*; connect-src 'none';"/>
<title>${title}</title>
<style>${BASE_CSS}</style>
</head>
<body>
${bodyHtml}
<script>${BRIDGE_JS}\n${scriptJs}</script>
</body>
</html>`;
}

const SKY_WIDGET_HTML = wrapHtml(
  'myAeon Sky Snapshot',
  `<div class="card" id="app"><div class="waiting">Waiting for myAeon sky snapshot…</div></div>`,
  `
const root = document.getElementById('app');
let state = { data: null, selected: '' };
const getTheme = bindThemeToggle(null);
function render() {
  const data = state.data;
  if (!data || !Array.isArray(data.planets)) return;
  window.__lastRender = render;
  root.textContent = '';
  const header = el('div', { class: 'header' });
  const hLeft = el('div');
  hLeft.appendChild(el('div', { class: 'eyebrow' }, 'myAeon · Tropical Geocentric Sky'));
  hLeft.appendChild(el('div', { class: 'title' }, data.date ? ('Sky Snapshot · ' + data.date) : 'Live Sky Snapshot'));
  const basis = data.timeBasis === 'london-noon' ? 'Evaluated at 12:00 Europe/London' : (data.at || '');
  hLeft.appendChild(el('div', { class: 'sub' }, basis));
  header.appendChild(hLeft);
  const actions = el('div', { class: 'actions' });
  const themeBtn = el('button', { type: 'button' }, getTheme() === 'dark' ? 'Light' : 'Dark');
  themeBtn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    themeBtn.textContent = next === 'dark' ? 'Light' : 'Dark';
  });
  actions.appendChild(themeBtn);
  if (data.webLinks && typeof data.webLinks.solarViewer === 'string' && /^https:\/\//.test(data.webLinks.solarViewer)) {
    actions.appendChild(el('a', { class: 'btn-link', href: data.webLinks.solarViewer, target: '_blank', rel: 'noopener noreferrer' }, '3D Viewer ↗'));
  }
  header.appendChild(actions);
  root.appendChild(header);

  const grid = el('div', { class: 'grid' });
  const wheelWrap = el('div', { class: 'wheel-wrap' });
  const selected = state.selected || (data.focusedPlanet && data.focusedPlanet.id !== 'earth' ? data.focusedPlanet.name : 'Sun');
  drawWheel(wheelWrap, {
    points: data.planets,
    aspects: data.aspects || [],
    selected,
    label: 'Geocentric sky wheel',
    onSelect: (name) => { state.selected = name; render(); notifySize(); }
  });
  grid.appendChild(wheelWrap);

  const insp = el('div', { class: 'inspector' });
  const active = data.planets.find(p => p.name === selected) || data.planets[0];
  if (active) {
    insp.appendChild(el('h3', null, (GLYPHS[active.name] || '') + ' ' + active.name + ' — ' + active.sign + ' ' + Number(active.degree).toFixed(2) + '°'));
    const pills = el('div', { class: 'pill-row' });
    if (active.element) pills.appendChild(el('span', { class: 'pill' }, active.element));
    if (active.modality) pills.appendChild(el('span', { class: 'pill' }, active.modality));
    if (active.dignity) pills.appendChild(el('span', { class: 'pill dignity' }, active.dignity));
    if (active.retrograde) pills.appendChild(el('span', { class: 'pill retro' }, 'Retrograde'));
    insp.appendChild(pills);
    if (active.archetype) insp.appendChild(el('div', { class: 'muted' }, active.archetype));
    const rel = (data.aspects || []).filter(a => a.first === active.name || a.second === active.name).slice(0, 5);
    if (rel.length) {
      const ul = el('ul', { class: 'list' });
      for (const a of rel) {
        const other = a.first === active.name ? a.second : a.first;
        const li = el('li', { class: 'clickable' });
        li.appendChild(el('span', null, a.aspect + ' ' + other));
        li.appendChild(el('span', { class: 'muted' }, Number(a.orb).toFixed(2) + '° orb'));
        li.addEventListener('click', () => { state.selected = other; render(); notifySize(); });
        ul.appendChild(li);
      }
      insp.appendChild(ul);
    }
  }
  const planetsList = el('ul', { class: 'list' });
  for (const p of data.planets) {
    const li = el('li', { class: 'clickable' + (active && p.name === active.name ? ' selected' : '') });
    li.appendChild(el('span', null, (GLYPHS[p.name] || '') + ' ' + p.name + (p.retrograde ? ' ℞' : '')));
    li.appendChild(el('span', { class: 'muted' }, p.sign + ' ' + Number(p.degree).toFixed(1) + '°'));
    li.addEventListener('click', () => { state.selected = p.name; render(); notifySize(); });
    planetsList.appendChild(li);
  }
  insp.appendChild(planetsList);
  grid.appendChild(insp);
  root.appendChild(grid);

  if (data.moon) {
    const pct = Number.isFinite(Number(data.moon.illumination)) ? Math.round(Number(data.moon.illumination) * 100) + '% lit' : '';
    const note = el('div', { class: 'note' });
    note.appendChild(el('strong', null, data.moon.phaseName + (pct ? ' · ' + pct : '') + ' — '));
    note.appendChild(document.createTextNode(data.moon.reflectionTheme || 'Symbolic phase bucket (not an exact peak event).'));
    root.appendChild(note);
  }
}
connectHost((payload) => { state.data = payload; render(); });
`,
);

const CHART_WIDGET_HTML = wrapHtml(
  'myAeon Chart Snapshot',
  `<div class="card" id="app"><div class="waiting">Waiting for myAeon chart calculation…</div></div>`,
  `
const root = document.getElementById('app');
let state = { data: null, mode: 'natal', selected: 'Sun' };
bindThemeToggle(null);
function render() {
  const payload = state.data;
  const chart = payload && (payload.chart || payload);
  if (!chart || !chart.natal) {
    root.textContent = '';
    root.appendChild(el('div', { class: 'waiting' }, 'No timed natal chart available. Confirm birth time and birthplace to display chart placements.'));
    return;
  }
  window.__lastRender = render;
  const known = chart.confidence === 'known';
  const snap = Array.isArray(chart.snapshots) && chart.snapshots[0] ? chart.snapshots[0] : null;
  const hasTransit = Boolean(snap);
  const mode = state.mode === 'transit' && hasTransit ? 'transit' : 'natal';

  root.textContent = '';
  const header = el('div', { class: 'header' });
  const hLeft = el('div');
  hLeft.appendChild(el('div', { class: 'eyebrow' }, known ? 'myAeon · Tropical Placidus' : 'myAeon · Approximate Positions'));
  hLeft.appendChild(el('div', { class: 'title' }, mode === 'transit' ? ('Natal + Transit · ' + snap.date) : 'Natal Chart Snapshot'));
  hLeft.appendChild(el('div', { class: 'sub' }, known ? 'Select any point to inspect verified aspects (≤ 6° orb).' : 'Estimated birth time — houses, angles, and wheel omitted.'));
  header.appendChild(hLeft);
  const actions = el('div', { class: 'actions' });
  if (hasTransit) {
    const bNatal = el('button', { type: 'button', class: mode === 'natal' ? 'active' : '' }, 'Natal');
    bNatal.addEventListener('click', () => { state.mode = 'natal'; render(); notifySize(); });
    const bTransit = el('button', { type: 'button', class: mode === 'transit' ? 'active' : '' }, 'Transits');
    bTransit.addEventListener('click', () => { state.mode = 'transit'; render(); notifySize(); });
    actions.appendChild(bNatal);
    actions.appendChild(bTransit);
  }
  header.appendChild(actions);
  root.appendChild(header);

  const points = [...(chart.natal.planets || []), ...(known ? (chart.natal.angles || []) : [])];
  const houses = known ? (chart.natal.houses || []) : [];
  const aspects = mode === 'transit' ? (snap.natalAspects || []) : (chart.natal.aspects || []);

  if (known) {
    const grid = el('div', { class: 'grid' });
    const wheelWrap = el('div', { class: 'wheel-wrap' });
    drawWheel(wheelWrap, {
      points,
      transits: mode === 'transit' ? (snap.planets || []) : [],
      houses,
      aspects,
      selected: state.selected,
      label: mode === 'transit' ? 'Natal and transit bi-wheel' : 'Natal chart wheel',
      onSelect: (name) => { state.selected = name; render(); notifySize(); }
    });
    grid.appendChild(wheelWrap);

    const insp = el('div', { class: 'inspector' });
    const selPt = points.find(p => p.name === state.selected) || points[0];
    if (selPt) {
      insp.appendChild(el('h3', null, selPt.name.replaceAll('_', ' ') + ' — ' + selPt.sign + ' ' + Number(selPt.degree).toFixed(2) + '°'));
      const pills = el('div', { class: 'pill-row' });
      if (selPt.house) pills.appendChild(el('span', { class: 'pill' }, selPt.house.replaceAll('_', ' ')));
      if (selPt.retrograde) pills.appendChild(el('span', { class: 'pill retro' }, 'Retrograde'));
      insp.appendChild(pills);
      const rel = aspects.filter(a => mode === 'transit' ? a.natal === selPt.name : (a.first === selPt.name || a.second === selPt.name)).slice(0, 8);
      if (rel.length) {
        const ul = el('ul', { class: 'list' });
        for (const a of rel) {
          const text = mode === 'transit'
            ? ('T. ' + a.transit + ' ' + a.aspect)
            : (a.aspect + ' ' + (a.first === selPt.name ? a.second : a.first));
          const li = el('li');
          li.appendChild(el('span', null, text.replaceAll('_', ' ')));
          li.appendChild(el('span', { class: 'muted' }, Number(a.orb).toFixed(2) + '°'));
          ul.appendChild(li);
        }
        insp.appendChild(ul);
      } else {
        insp.appendChild(el('div', { class: 'muted' }, 'No verified ≤ 6° aspects for this point.'));
      }
    }
    grid.appendChild(insp);
    root.appendChild(grid);
  } else {
    const ul = el('ul', { class: 'list' });
    for (const p of points) {
      const li = el('li');
      li.appendChild(el('span', null, p.name + (p.retrograde ? ' ℞' : '')));
      li.appendChild(el('span', { class: 'muted' }, p.sign + ' ' + Number(p.degree).toFixed(1) + '° (approx)'));
      ul.appendChild(li);
    }
    root.appendChild(ul);
  }

  if (Array.isArray(chart.limitations) && chart.limitations.length) {
    root.appendChild(el('div', { class: 'note' }, chart.limitations[0]));
  }
}
connectHost((payload) => { state.data = payload; render(); });
`,
);

const AUDIO_WIDGET_HTML = wrapHtml(
  'myAeon Reading Audio',
  `<div class="card" id="app"><div class="waiting">Waiting for myAeon audio narration…</div></div>`,
  `
const root = document.getElementById('app');
function fmt(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return m + ':' + String(s).padStart(2, '0');
}
bindThemeToggle(null);
function render(data) {
  if (!data || !data.audioUrl || !/^https?:\/\//.test(data.audioUrl)) {
    root.textContent = '';
    root.appendChild(el('div', { class: 'waiting' }, 'Audio narration unavailable.'));
    return;
  }
  root.textContent = '';
  const header = el('div', { class: 'header' });
  const left = el('div');
  left.appendChild(el('div', { class: 'eyebrow' }, 'myAeon · Reading Narration'));
  left.appendChild(el('div', { class: 'title' }, data.title || 'Spoken Reading'));
  const meta = [data.voice || 'aura-2', data.ambienceApplied ? 'with ambience' : 'voice only'];
  if (data.durationSeconds) meta.push(fmt(data.durationSeconds));
  left.appendChild(el('div', { class: 'sub' }, meta.join(' · ')));
  header.appendChild(left);
  const actions = el('div', { class: 'actions' });
  actions.appendChild(el('a', { class: 'btn-link', href: data.audioUrl, download: 'myaeon-reading.' + (data.ext || 'm4a') }, 'Download'));
  header.appendChild(actions);
  root.appendChild(header);

  const audio = el('audio', { preload: 'metadata', src: data.audioUrl });
  const bar = el('div', { class: 'player-bar' });
  const playBtn = el('button', { type: 'button', class: 'play-btn', 'aria-label': 'Play narration' }, '▶');
  const scrub = el('input', { type: 'range', class: 'scrubber', min: 0, max: data.durationSeconds || 100, step: 0.1, value: 0, 'aria-label': 'Seek' });
  const time = el('div', { class: 'time' }, '0:00 / ' + fmt(data.durationSeconds || 0));
  bar.appendChild(playBtn);
  bar.appendChild(scrub);
  bar.appendChild(time);
  root.appendChild(bar);

  const rates = el('div', { class: 'actions' });
  for (const r of [0.85, 1, 1.25, 1.5]) {
    const rb = el('button', { type: 'button', class: r === 1 ? 'active' : '' }, r + '×');
    rb.addEventListener('click', () => {
      audio.playbackRate = r;
      for (const child of rates.children) child.classList.remove('active');
      rb.classList.add('active');
    });
    rates.appendChild(rb);
  }
  root.appendChild(rates);

  const errEl = el('div', { class: 'error' });
  root.appendChild(errEl);

  playBtn.addEventListener('click', async () => {
    errEl.textContent = '';
    if (audio.paused) {
      try { await audio.play(); } catch { errEl.textContent = 'Press play again or use the Download link (this recording may have expired).'; }
    } else {
      audio.pause();
    }
  });
  audio.addEventListener('play', () => { playBtn.textContent = '⏸'; playBtn.setAttribute('aria-label', 'Pause narration'); });
  audio.addEventListener('pause', () => { playBtn.textContent = '▶'; playBtn.setAttribute('aria-label', 'Play narration'); });
  audio.addEventListener('ended', () => { playBtn.textContent = '▶'; });
  audio.addEventListener('loadedmetadata', () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) scrub.max = audio.duration;
    time.textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration || data.durationSeconds || 0);
  });
  audio.addEventListener('timeupdate', () => {
    scrub.value = audio.currentTime;
    time.textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration || data.durationSeconds || 0);
  });
  audio.addEventListener('error', () => {
    errEl.textContent = 'Could not load audio. This temporary link may have expired — request a fresh narration.';
  });
  scrub.addEventListener('input', () => {
    audio.currentTime = Number(scrub.value);
  });
  root.appendChild(audio);

  if (data.expiresAt) {
    root.appendChild(el('div', { class: 'note' }, 'Listener-initiated playback (no autoplay). Temporary private link expires at ' + new Date(data.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '.'));
  }
  if (data.transcript) {
    const toggle = el('button', { type: 'button', style: 'margin-top:8px;' }, 'Show transcript');
    const box = el('div', { class: 'transcript', style: 'display:none;' }, data.transcript);
    toggle.addEventListener('click', () => {
      const open = box.style.display === 'none';
      box.style.display = open ? 'block' : 'none';
      toggle.textContent = open ? 'Hide transcript' : 'Show transcript';
      notifySize();
    });
    root.appendChild(toggle);
    root.appendChild(box);
  }
}
connectHost(render);
`,
);

export function getMcpUiResources(origin = 'https://myaeon.acuity.institute') {
  const safeOrigin = String(origin || 'https://myaeon.acuity.institute').trim().replace(/\/+$/, '');
  return [
    {
      uri: UI_URIS.skySnapshot,
      name: 'myAeon Interactive Sky Snapshot',
      description: 'Self-contained inline zodiac wheel displaying geocentric Sun–Pluto positions, retrograde flags, ≤6° aspects, and lunar phase bucket.',
      mimeType: MCP_APP_MIME_TYPE,
      text: SKY_WIDGET_HTML,
      _meta: {
        ui: {
          prefersBorder: true,
          csp: { connectDomains: [], resourceDomains: [] },
        },
      },
    },
    {
      uri: UI_URIS.chartWheel,
      name: 'myAeon Interactive Natal & Transit Wheel',
      description: 'Self-contained inline Placidus natal/transit bi-wheel (omits houses/angles/wheel when birth time is estimated or unknown).',
      mimeType: MCP_APP_MIME_TYPE,
      text: CHART_WIDGET_HTML,
      _meta: {
        ui: {
          prefersBorder: true,
          csp: { connectDomains: [], resourceDomains: [] },
        },
      },
    },
    {
      uri: UI_URIS.audioPlayer,
      name: 'myAeon Inline Audio Narration Player',
      description: 'Listener-initiated audio player (no autoplay) with seek scrubber, playback speed, download link, and collapsible transcript.',
      mimeType: MCP_APP_MIME_TYPE,
      text: AUDIO_WIDGET_HTML,
      _meta: {
        ui: {
          prefersBorder: true,
          csp: { connectDomains: [], resourceDomains: [safeOrigin] },
        },
      },
    },
  ];
}

export const MCP_UI_RESOURCES = getMcpUiResources();
