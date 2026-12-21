/**
 * Pure, zero-dependency SVG wheel renderer for myAeon sky snapshots and charts.
 * Produces sanitized, self-contained SVG (no scripts, foreignObject, or external URLs).
 */

const SIGNS = [
  { name: 'Aries', glyph: '♈' },
  { name: 'Taurus', glyph: '♉' },
  { name: 'Gemini', glyph: '♊' },
  { name: 'Cancer', glyph: '♋' },
  { name: 'Leo', glyph: '♌' },
  { name: 'Virgo', glyph: '♍' },
  { name: 'Libra', glyph: '♎' },
  { name: 'Scorpio', glyph: '♏' },
  { name: 'Sagittarius', glyph: '♐' },
  { name: 'Capricorn', glyph: '♑' },
  { name: 'Aquarius', glyph: '♒' },
  { name: 'Pisces', glyph: '♓' },
];

const PLANET_GLYPHS = {
  Sun: '☉',
  Moon: '☽',
  Mercury: '☿',
  Venus: '♀',
  Mars: '♂',
  Jupiter: '♃',
  Saturn: '♄',
  Uranus: '♅',
  Neptune: '♆',
  Pluto: '♇',
  Ascendant: 'AC',
  Medium_Coeli: 'MC',
  Descendant: 'DC',
  Imum_Coeli: 'IC',
};

const PALETTES = {
  dark: {
    bgOuter: '#0a1020',
    bgInner: '#131d36',
    frame: '#1d2740',
    ringGold: '#c59b48',
    ringMuted: '#b68e43',
    text: '#eef2f7',
    muted: '#9ba9c1',
    accentGold: '#e2bd6b',
    accentCyan: '#7feaff',
    aspectSoft: '#69c6db',
    aspectHard: '#d79772',
    aspectConj: '#e2bd6b',
    badgeBg: '#10192e',
    badgeActiveBg: '#d4a437',
    badgeActiveText: '#101422',
    retro: '#f0a67c',
  },
  light: {
    bgOuter: '#f5f1e8',
    bgInner: '#fffdf8',
    frame: '#e5dcc8',
    ringGold: '#a47c2d',
    ringMuted: '#b4924c',
    text: '#182133',
    muted: '#5f6b80',
    accentGold: '#8c651c',
    accentCyan: '#1a7f96',
    aspectSoft: '#22879e',
    aspectHard: '#be6a3d',
    aspectConj: '#a47c2d',
    badgeBg: '#fffdf8',
    badgeActiveBg: '#a47c2d',
    badgeActiveText: '#ffffff',
    retro: '#b34f24',
  },
};

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normDeg(deg) {
  return ((Number(deg) % 360) + 360) % 360;
}

function polar(longitude, radius, ascendant = 0, cx = 250, cy = 250) {
  const angle = ((180 - longitude + ascendant) * Math.PI) / 180;
  return {
    x: +(cx + Math.cos(angle) * radius).toFixed(2),
    y: +(cy - Math.sin(angle) * radius).toFixed(2),
  };
}

function layoutPoints(points, baseRadius, asc) {
  const sorted = [...points].sort((a, b) => normDeg(a.longitude) - normDeg(b.longitude));
  const placed = [];
  for (let i = 0; i < sorted.length; i++) {
    const point = sorted[i];
    const lon = normDeg(point.longitude);
    const nearby = placed.filter((prev) => {
      const diff = Math.abs(((lon - prev.lon + 540) % 360) - 180);
      return diff < 11;
    });
    const tier = nearby.length % 3;
    const radius = baseRadius - tier * 24;
    const pos = polar(lon, radius, asc);
    placed.push({ ...point, lon, radius, ...pos });
  }
  return placed;
}

function moonPhaseSvg(angleDeg, cx, cy, r, palette) {
  const angle = normDeg(angleDeg || 0);
  const rad = (angle * Math.PI) / 180;
  const rx = Math.abs(Math.cos(rad)) * r;
  const waxing = angle <= 180;
  const gibbous = angle > 90 && angle < 270;
  const lit = palette.accentGold;
  const dark = palette.bgOuter;
  const d = [
    `M ${cx} ${cy - r}`,
    `A ${r} ${r} 0 0 ${waxing ? 1 : 0} ${cx} ${cy + r}`,
    `A ${rx.toFixed(2)} ${r} 0 0 ${waxing ? (gibbous ? 1 : 0) : (gibbous ? 0 : 1)} ${cx} ${cy - r}`,
    'Z',
  ].join(' ');
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${dark}" stroke="${palette.ringMuted}" stroke-opacity="0.55" stroke-width="1"/>`
    + `<path d="${d}" fill="${lit}" fill-opacity="0.92"/>`;
}

function formatDegree(lon) {
  const d = normDeg(lon) % 30;
  return `${d.toFixed(1)}°`;
}

/**
 * Render a clean, self-contained wheel SVG for sky or chart snapshots.
 * Never invents houses or angles when none are supplied.
 */
export function renderWheelSvg({
  points = [],
  transits = [],
  houses = [],
  aspects = [],
  theme = 'dark',
  title = 'myAeon',
  subtitle = 'TROPICAL · GEOCENTRIC',
  caption = '',
  focusPlanet = '',
  moon = null,
} = {}) {
  const p = PALETTES[theme === 'light' ? 'light' : 'dark'];
  const validHouses = Array.isArray(houses) && houses.length === 12 ? houses : [];
  const asc = validHouses.length === 12 ? normDeg(validHouses[0].longitude) : 0;
  const focusLower = String(focusPlanet || '').trim().toLowerCase();
  const safePoints = points.filter((pt) => pt && Number.isFinite(Number(pt.longitude)));
  const safeTransits = Array.isArray(transits)
    ? transits.filter((pt) => pt && Number.isFinite(Number(pt.longitude)))
    : [];

  const placed = layoutPoints(safePoints, 156, asc);
  const byName = new Map(safePoints.map((pt) => [pt.name, pt]));
  const transitByName = new Map(safeTransits.map((pt) => [pt.name, pt]));

  const parts = [];
  const ariaLabel = escapeXml(`${title} — ${subtitle}${caption ? ` — ${caption}` : ''}`);
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 548" width="500" height="548" role="img" aria-label="${ariaLabel}">`,
    `<defs>`,
    `<radialGradient id="aeon-wheel-bg" cx="50%" cy="46%" r="54%">`,
    `<stop offset="0%" stop-color="${p.bgInner}"/>`,
    `<stop offset="100%" stop-color="${p.bgOuter}"/>`,
    `</radialGradient>`,
    `</defs>`,
    `<rect x="0" y="0" width="500" height="548" rx="18" fill="${p.bgOuter}" stroke="${p.frame}" stroke-width="1"/>`,
    `<circle cx="250" cy="250" r="228" fill="url(#aeon-wheel-bg)" stroke="${p.ringGold}" stroke-width="1.5"/>`,
    `<circle cx="250" cy="250" r="200" fill="none" stroke="${p.ringMuted}" stroke-opacity="0.45" stroke-width="1"/>`,
    `<circle cx="250" cy="250" r="184" fill="none" stroke="${p.ringMuted}" stroke-opacity="0.45" stroke-width="1"/>`,
    `<circle cx="250" cy="250" r="102" fill="none" stroke="${p.ringMuted}" stroke-opacity="0.28" stroke-width="1"/>`,
    `<circle cx="250" cy="250" r="52" fill="${p.bgOuter}" fill-opacity="0.65" stroke="${p.ringMuted}" stroke-opacity="0.35" stroke-width="1"/>`,
  );

  // 12 zodiac segments + 5-degree minor ticks
  for (let i = 0; i < 12; i++) {
    const startDeg = i * 30;
    const outer = polar(startDeg, 228, asc);
    const inner = polar(startDeg, 184, asc);
    const labelPos = polar(startDeg + 15, 213, asc);
    parts.push(
      `<line x1="${inner.x}" y1="${inner.y}" x2="${outer.x}" y2="${outer.y}" stroke="${p.ringMuted}" stroke-opacity="0.55" stroke-width="1"/>`,
      `<text x="${labelPos.x}" y="${labelPos.y}" text-anchor="middle" dominant-baseline="central" fill="${p.accentGold}" font-family="DejaVu Sans, Segoe UI Symbol, system-ui, sans-serif" font-size="18">${SIGNS[i].glyph}<title>${SIGNS[i].name}</title></text>`,
    );
    for (let step = 5; step < 30; step += 5) {
      const a = polar(startDeg + step, 184, asc);
      const b = polar(startDeg + step, step === 15 ? 193 : 189, asc);
      parts.push(
        `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${p.ringMuted}" stroke-opacity="0.32" stroke-width="0.8"/>`,
      );
    }
  }

  // Optional Placidus houses (only when all 12 cusps are verified)
  if (validHouses.length === 12) {
    for (let i = 0; i < 12; i++) {
      const cusp = normDeg(validHouses[i].longitude);
      const next = normDeg(validHouses[(i + 1) % 12].longitude);
      const mid = cusp + (((next - cusp) + 360) % 360) / 2;
      const a = polar(cusp, 52, asc);
      const b = polar(cusp, 184, asc);
      const t = polar(mid, 68, asc);
      const isAngular = i % 3 === 0;
      parts.push(
        `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${p.accentCyan}" stroke-opacity="${isAngular ? '0.62' : '0.26'}" stroke-width="${isAngular ? '1.3' : '0.8'}"/>`,
        `<text x="${t.x}" y="${t.y}" text-anchor="middle" dominant-baseline="central" fill="${p.muted}" font-family="system-ui, sans-serif" font-size="10">${i + 1}</text>`,
      );
    }
  }

  // Aspect chords inside the inner circle
  const aspectList = Array.isArray(aspects) ? aspects.slice(0, 28) : [];
  for (const asp of aspectList) {
    const firstName = asp.first ?? asp.natal;
    const secondName = asp.second ?? asp.transit;
    const first = byName.get(firstName);
    const second = asp.transit ? transitByName.get(secondName) : byName.get(secondName);
    if (!first || !second) continue;
    const type = String(asp.aspect || '').toLowerCase();
    const focused = focusLower
      && (String(firstName).toLowerCase() === focusLower || String(secondName).toLowerCase() === focusLower);
    const color = type === 'square' || type === 'opposition'
      ? p.aspectHard
      : type === 'conjunction'
        ? p.aspectConj
        : p.aspectSoft;
    const opacity = focusLower ? (focused ? '0.88' : '0.13') : (asp.orb <= 2 ? '0.65' : '0.32');
    const a = polar(first.longitude, 102, asc);
    const b = polar(second.longitude, 102, asc);
    const orbLabel = Number.isFinite(Number(asp.orb)) ? ` (orb ${Number(asp.orb).toFixed(2)}°)` : '';
    parts.push(
      `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${color}" stroke-opacity="${opacity}" stroke-width="${focused ? '1.6' : '1.05'}"><title>${escapeXml(`${firstName} ${type} ${secondName}${orbLabel}`)}</title></line>`,
    );
  }

  // Inner emblem
  parts.push(
    `<text x="250" y="246" text-anchor="middle" fill="${p.accentGold}" font-family="Georgia, serif" font-size="14" letter-spacing="0.06em">${escapeXml(title)}</text>`,
    `<text x="250" y="262" text-anchor="middle" fill="${p.muted}" font-family="system-ui, sans-serif" font-size="7.2" letter-spacing="0.12em">${escapeXml(validHouses.length === 12 ? 'PLACIDUS · TROPICAL' : 'GEOCENTRIC · TROPICAL')}</text>`,
  );

  // Main planetary & angle markers
  for (const pt of placed) {
    const isFocused = focusLower && pt.name.toLowerCase() === focusLower;
    const tickOuter = polar(pt.lon, 184, asc);
    const tickInner = polar(pt.lon, pt.radius + 13, asc);
    const glyph = PLANET_GLYPHS[pt.name] || pt.name.slice(0, 2);
    const signLabel = pt.sign || SIGNS[Math.floor(pt.lon / 30) % 12].name;
    const retro = pt.retrograde ? ' ℞' : '';
    const houseLabel = pt.house ? `, ${pt.house.replaceAll('_', ' ')}` : '';
    const dignityLabel = pt.dignity ? ` · ${pt.dignity}` : '';
    const tooltip = escapeXml(`${pt.name}: ${signLabel} ${formatDegree(pt.lon)}${retro}${houseLabel}${dignityLabel}`);
    parts.push(
      `<g>`,
      `<title>${tooltip}</title>`,
      `<line x1="${tickOuter.x}" y1="${tickOuter.y}" x2="${tickInner.x}" y2="${tickInner.y}" stroke="${isFocused ? p.accentCyan : p.ringGold}" stroke-opacity="${isFocused ? '0.9' : '0.42'}" stroke-width="0.9"/>`,
      `<circle cx="${tickOuter.x}" cy="${tickOuter.y}" r="2.2" fill="${isFocused ? p.accentCyan : p.ringGold}"/>`,
      `<circle cx="${pt.x}" cy="${pt.y}" r="${isFocused ? '15.5' : '13'}" fill="${isFocused ? p.badgeActiveBg : p.badgeBg}" stroke="${isFocused ? p.accentCyan : p.ringGold}" stroke-width="${isFocused ? '1.8' : '1.15'}"/>`,
      `<text x="${pt.x}" y="${pt.y + 0.5}" text-anchor="middle" dominant-baseline="central" fill="${isFocused ? p.badgeActiveText : p.text}" font-family="DejaVu Sans, Segoe UI Symbol, system-ui, sans-serif" font-size="${glyph.length > 1 ? '8.5' : '12.5'}" font-weight="${isFocused ? '700' : '500'}">${escapeXml(glyph)}</text>`,
    );
    if (pt.retrograde) {
      parts.push(
        `<text x="${(pt.x + 11.5).toFixed(2)}" y="${(pt.y - 9).toFixed(2)}" text-anchor="middle" fill="${p.retro}" font-family="system-ui, sans-serif" font-size="8" font-weight="700">R</text>`,
      );
    }
    parts.push(`</g>`);
  }

  // Optional outer transit ring markers
  if (safeTransits.length) {
    for (const tr of safeTransits) {
      const at = polar(normDeg(tr.longitude), 192, asc);
      const glyph = PLANET_GLYPHS[tr.name] || tr.name.slice(0, 2);
      const signLabel = tr.sign || SIGNS[Math.floor(normDeg(tr.longitude) / 30) % 12].name;
      parts.push(
        `<g><title>${escapeXml(`Transit ${tr.name}: ${signLabel} ${formatDegree(tr.longitude)}${tr.retrograde ? ' ℞' : ''}`)}</title>`
        + `<circle cx="${at.x}" cy="${at.y}" r="6.5" fill="${p.bgOuter}" stroke="${p.accentCyan}" stroke-width="1"/>`
        + `<text x="${at.x}" y="${at.y + 0.5}" text-anchor="middle" dominant-baseline="central" fill="${p.accentCyan}" font-family="DejaVu Sans, Segoe UI Symbol, system-ui, sans-serif" font-size="7">${escapeXml(glyph)}</text></g>`,
      );
    }
  }

  // Footer band: subtitle, caption, and optional lunar phase chip
  parts.push(
    `<line x1="28" y1="490" x2="472" y2="490" stroke="${p.frame}" stroke-width="1"/>`,
    `<text x="32" y="512" fill="${p.text}" font-family="system-ui, sans-serif" font-size="11.5" font-weight="600">${escapeXml(subtitle)}</text>`,
  );
  if (caption) {
    parts.push(
      `<text x="32" y="529" fill="${p.muted}" font-family="system-ui, sans-serif" font-size="10">${escapeXml(caption)}</text>`,
    );
  }
  if (moon && Number.isFinite(Number(moon.angle))) {
    const pct = Number.isFinite(Number(moon.illumination)) ? `${Math.round(Number(moon.illumination) * 100)}%` : '';
    parts.push(
      moonPhaseSvg(moon.angle, 456, 518, 12, p),
      `<text x="436" y="513" text-anchor="end" fill="${p.text}" font-family="system-ui, sans-serif" font-size="10.5" font-weight="500">${escapeXml(moon.phaseName || 'Moon')}</text>`,
      `<text x="436" y="528" text-anchor="end" fill="${p.muted}" font-family="system-ui, sans-serif" font-size="9.5">${escapeXml(pct ? `${pct} lit · bucket` : 'symbolic bucket')}</text>`,
    );
  }

  parts.push(`</svg>`);
  return parts.join('');
}

export function buildSkySnapshotSvg(sky, { theme = 'dark', planet = '', date = '', timeBasis = '' } = {}) {
  const basisLabel = timeBasis === 'london-noon'
    ? `${date || sky?.at?.slice(0, 10) || ''} · 12:00 Europe/London snapshot`
    : timeBasis === 'exact-instant'
      ? `${sky?.at || ''} (UTC instant)`
      : `Live sky · ${sky?.at?.slice(0, 16).replace('T', ' ') || ''} UTC`;
  const subtitle = date ? `Sky Snapshot · ${date}` : 'Sky Snapshot';
  return renderWheelSvg({
    points: sky?.planets || [],
    aspects: sky?.aspects || [],
    theme,
    title: 'myAeon',
    subtitle,
    caption: basisLabel.trim(),
    focusPlanet: planet,
    moon: sky?.moon || null,
  });
}

export function buildChartSnapshotSvg(chartContext, { theme = 'dark', mode = 'natal' } = {}) {
  const confidence = chartContext?.confidence || 'unconfirmed';
  const natal = chartContext?.natal;
  const firstSnapshot = chartContext?.snapshots?.[0] || null;
  if (!natal) {
    return buildSkySnapshotSvg(firstSnapshot || {}, {
      theme,
      date: chartContext?.selectedDate || '',
      timeBasis: 'london-noon',
    });
  }
  const known = confidence === 'known';
  const points = [
    ...(natal.planets || []),
    ...(known ? (natal.angles || []) : []),
  ];
  const houses = known ? (natal.houses || []) : [];
  const isTransit = mode === 'transit' && Boolean(firstSnapshot);
  const aspects = isTransit ? (firstSnapshot?.natalAspects || []) : (natal.aspects || []);
  const transits = isTransit ? (firstSnapshot?.planets || []) : [];
  const caption = known
    ? `Tropical · Placidus${isTransit ? ` · Transits ${firstSnapshot.date}` : ''}`
    : 'Approximate positions · houses & angles omitted (estimated time)';
  return renderWheelSvg({
    points,
    transits,
    houses,
    aspects,
    theme,
    title: 'myAeon',
    subtitle: isTransit ? 'Natal + Transit Snapshot' : 'Natal Chart Snapshot',
    caption,
    moon: firstSnapshot?.moon || null,
  });
}
