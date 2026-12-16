import { createRequire } from 'node:module';
const { Body, GeoVector, Ecliptic, MoonPhase } = createRequire(import.meta.url)('astronomy-engine');
const signs = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
export function sunLongitudeAt(instant) { return Ecliptic(GeoVector(Body.Sun, instant, true)).elon; }
export function skyAt(instant = new Date()) {
  const bodies = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
  const planets = bodies.map(name => {
    const longitude = Ecliptic(GeoVector(Body[name], instant, true)).elon;
    return { name, longitude: +longitude.toFixed(3), sign: signs[Math.floor(longitude / 30)], degree: +(longitude % 30).toFixed(2) };
  });
  const aspects = [];
  for (let i = 0; i < planets.length; i++) for (let j = i + 1; j < planets.length; j++) {
    const separation = Math.abs(((planets[i].longitude - planets[j].longitude + 540) % 360) - 180);
    for (const [angle, name] of [[0, 'conjunction'], [60, 'sextile'], [90, 'square'], [120, 'trine'], [180, 'opposition']]) {
      if (Math.abs(separation - angle) <= 6) aspects.push({ first: planets[i].name, second: planets[j].name, planets: [planets[i].name, planets[j].name], aspect: name, orb: +Math.abs(separation - angle).toFixed(2) });
    }
  }
  return { at: instant.toISOString(), frame: 'Geocentric tropical ecliptic longitude; astronomy-engine, aberration corrected', planets, aspects };
}

export function moonAt(instant) {
  const angle = MoonPhase(instant), fraction = (1 - Math.cos(angle * Math.PI / 180)) / 2;
  const names = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'];
  return { at: instant.toISOString(), source: 'astronomy-engine', angle: +angle.toFixed(3), illumination: +fraction.toFixed(4), phaseName: names[Math.floor((angle + 22.5) / 45) % 8] };
}

const SIGN_METADATA = {
  Aries: { element: 'Fire', modality: 'Cardinal', ruler: 'Mars' },
  Taurus: { element: 'Earth', modality: 'Fixed', ruler: 'Venus' },
  Gemini: { element: 'Air', modality: 'Mutable', ruler: 'Mercury' },
  Cancer: { element: 'Water', modality: 'Cardinal', ruler: 'Moon' },
  Leo: { element: 'Fire', modality: 'Fixed', ruler: 'Sun' },
  Virgo: { element: 'Earth', modality: 'Mutable', ruler: 'Mercury' },
  Libra: { element: 'Air', modality: 'Cardinal', ruler: 'Venus' },
  Scorpio: { element: 'Water', modality: 'Fixed', ruler: 'Mars' },
  Sagittarius: { element: 'Fire', modality: 'Mutable', ruler: 'Jupiter' },
  Capricorn: { element: 'Earth', modality: 'Cardinal', ruler: 'Saturn' },
  Aquarius: { element: 'Air', modality: 'Fixed', ruler: 'Uranus' },
  Pisces: { element: 'Water', modality: 'Mutable', ruler: 'Neptune' },
};

const DIGNITIES = {
  Sun: { domicile: ['Leo'], exaltation: ['Aries'], detriment: ['Aquarius'], fall: ['Libra'] },
  Moon: { domicile: ['Cancer'], exaltation: ['Taurus'], detriment: ['Capricorn'], fall: ['Scorpio'] },
  Mercury: { domicile: ['Gemini', 'Virgo'], exaltation: ['Virgo'], detriment: ['Sagittarius', 'Pisces'], fall: ['Pisces'] },
  Venus: { domicile: ['Taurus', 'Libra'], exaltation: ['Pisces'], detriment: ['Scorpio', 'Aries'], fall: ['Virgo'] },
  Mars: { domicile: ['Aries', 'Scorpio'], exaltation: ['Capricorn'], detriment: ['Libra', 'Taurus'], fall: ['Cancer'] },
  Jupiter: { domicile: ['Sagittarius', 'Pisces'], exaltation: ['Cancer'], detriment: ['Gemini', 'Virgo'], fall: ['Capricorn'] },
  Saturn: { domicile: ['Capricorn', 'Aquarius'], exaltation: ['Libra'], detriment: ['Cancer', 'Leo'], fall: ['Aries'] },
  Uranus: { domicile: ['Aquarius'], exaltation: ['Scorpio'], detriment: ['Leo'], fall: ['Taurus'] },
  Neptune: { domicile: ['Pisces'], exaltation: ['Cancer', 'Leo'], detriment: ['Virgo'], fall: ['Capricorn'] },
  Pluto: { domicile: ['Scorpio'], exaltation: [], detriment: ['Taurus'], fall: [] },
};

const BODY_ARCHETYPES = {
  Sun: { archetype: 'The Core — vitality, identity, conscious direction', domains: ['purpose', 'clarity', 'vitality'] },
  Moon: { archetype: 'The Tide — emotional rhythm, comfort, instinct', domains: ['inner', 'rest', 'needs'] },
  Mercury: { archetype: 'The Messenger — mind, speech, pattern', domains: ['communication', 'thinking', 'learning'] },
  Venus: { archetype: 'The Lover — beauty, value, connection', domains: ['love', 'aesthetics', 'pleasure'] },
  Mars: { archetype: 'The Warrior — drive, courage, will', domains: ['action', 'conflict', 'desire'] },
  Jupiter: { archetype: 'The Sage — expansion, faith, fortune', domains: ['growth', 'philosophy', 'travel'] },
  Saturn: { archetype: 'The Elder — structure, time, mastery', domains: ['discipline', 'responsibility', 'karma'] },
  Uranus: { archetype: 'The Awakener — innovation, liberation, surprise', domains: ['rebellion', 'insight', 'technology'] },
  Neptune: { archetype: 'The Mystic — dreams, intuition, dissolution', domains: ['spirit', 'imagination', 'compassion'] },
  Pluto: { archetype: 'The Transformer — depth, renewal, honest change', domains: ['transformation', 'depth', 'renewal'] },
};

const LUNAR_REFLECTIONS = [
  'Begin with one small intention',
  'Try a manageable first step',
  'Review friction and adjust the plan',
  'Refine what is already underway',
  'Notice what deserves recognition or perspective',
  'Keep what is useful and simplify the rest',
  'Review what can be finished or set aside',
  'Leave room to rest and prepare',
];

function computeDignity(name, sign) {
  const table = DIGNITIES[name];
  if (!table) return null;
  if (table.exaltation.includes(sign)) return 'exaltation';
  if (table.domicile.includes(sign)) return 'domicile';
  if (table.fall.includes(sign)) return 'fall';
  if (table.detriment.includes(sign)) return 'detriment';
  return null;
}

function isRetrograde(name, instant) {
  if (name === 'Sun' || name === 'Moon') return false;
  const before = Ecliptic(GeoVector(Body[name], new Date(+instant - 3600000), true)).elon;
  const after = Ecliptic(GeoVector(Body[name], new Date(+instant + 3600000), true)).elon;
  return (((after - before + 540) % 360) - 180) < 0;
}

export function detailedSkyAt(instant = new Date()) {
  const bodies = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
  const planets = bodies.map(name => {
    const longitude = Ecliptic(GeoVector(Body[name], instant, true)).elon;
    const sign = signs[Math.floor(longitude / 30) % 12];
    const meta = SIGN_METADATA[sign];
    const info = BODY_ARCHETYPES[name];
    return {
      id: name.toLowerCase(),
      name,
      longitude: +longitude.toFixed(3),
      sign,
      degree: +(longitude % 30).toFixed(2),
      element: meta.element,
      modality: meta.modality,
      ruler: meta.ruler,
      retrograde: isRetrograde(name, instant),
      dignity: computeDignity(name, sign),
      archetype: info.archetype,
      domains: info.domains,
    };
  });
  const aspects = [];
  for (let i = 0; i < planets.length; i++) for (let j = i + 1; j < planets.length; j++) {
    const separation = Math.abs(((planets[i].longitude - planets[j].longitude + 540) % 360) - 180);
    for (const [angle, name] of [[0, 'conjunction'], [60, 'sextile'], [90, 'square'], [120, 'trine'], [180, 'opposition']]) {
      const orb = Math.abs(separation - angle);
      if (orb <= 6) {
        aspects.push({ first: planets[i].name, second: planets[j].name, planets: [planets[i].name, planets[j].name], aspect: name, orb: +orb.toFixed(2) });
      }
    }
  }
  aspects.sort((a, b) => a.orb - b.orb);
  const moon = moonAt(instant);
  const bucket = Math.floor((moon.angle + 22.5) / 45) % 8;
  return {
    at: instant.toISOString(),
    zodiac: 'Tropical',
    frame: 'Geocentric tropical ecliptic longitude; astronomy-engine, aberration corrected',
    ephemeris: 'astronomy-engine',
    planets,
    aspects,
    moon: {
      ...moon,
      reflectionTheme: LUNAR_REFLECTIONS[bucket],
      interpretationLimit: 'Optional symbolic reflection; no inferred mood, exact lunation event or physiological effect.',
    },
    earthGrounding: {
      id: 'earth',
      name: 'Earth',
      role: 'Heliocentric 3D viewer and grounding reflection only; Earth has no geocentric natal or sky placement.',
      archetype: 'Home — embodiment, growth, belonging',
      domains: ['grounding', 'family', 'health'],
    },
  };
}
