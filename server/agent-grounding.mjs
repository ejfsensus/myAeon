import { SUPPORTIVE_GUIDANCE } from './supportive-guidance.mjs';

export const GROUNDING_VERSION = '3';

export function publicOrigin() {
  return (process.env.MYAEON_PUBLIC_ORIGIN || 'https://myaeon.acuity.institute').trim().replace(/\/+$/, '');
}

const VALID_PLANETS = new Set(['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']);
const VALID_VIEWS = new Set(['solar', 'chart', 'reading', 'zeus']);
const VALID_MODES = new Set(['today', 'full']);
const VALID_FOCUSES = new Set(['connection', 'work', 'rest', 'inner']);
const VALID_CAPACITIES = new Set(['low', 'steady', 'full']);

export function buildDeepLinks(options = {}) {
  const origin = publicOrigin();
  const date = typeof options.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(options.date) ? options.date : undefined;
  const planet = typeof options.planet === 'string' && VALID_PLANETS.has(options.planet.toLowerCase())
    ? options.planet.toLowerCase() : undefined;
  const flat = options.flat === true;
  const mode = typeof options.mode === 'string' && VALID_MODES.has(options.mode) ? options.mode : 'today';
  const focus = typeof options.focus === 'string' && VALID_FOCUSES.has(options.focus) ? options.focus : undefined;
  const capacity = typeof options.capacity === 'string' && VALID_CAPACITIES.has(options.capacity) ? options.capacity : undefined;
  const view = typeof options.view === 'string' && VALID_VIEWS.has(options.view) ? options.view : undefined;

  const makeUrl = params => {
    const search = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') search.set(k, String(v));
    }
    const qs = search.toString();
    return `${origin}/app${qs ? `?${qs}` : ''}`;
  };

  return {
    appHome: `${origin}/app`,
    solarViewer: makeUrl({ view: 'solar', date, ...(flat ? { flat: '1' } : {}) }),
    planetViewer: makeUrl({ view: 'solar', date, ...(planet ? { planet } : {}), ...(flat ? { flat: '1' } : {}) }),
    planetViewerTemplate: `${origin}/app?view=solar${date ? `&date=${date}` : ''}&planet={planet}`,
    readingStarter: makeUrl({ view: 'reading', mode, date, focus, capacity }),
    zeusUrl: makeUrl({ view: 'zeus', date, planet }),
    ...(view ? { selectedViewUrl: makeUrl({ view, date, planet, ...(view === 'solar' && flat ? { flat: '1' } : {}), ...(view === 'reading' ? { mode, focus, capacity } : {}) }) } : {}),
  };
}

export function aspectEvidence(context) {
  const names = { Medium_Coeli: 'Midheaven', Imum_Coeli: 'IC' };
  const label = name => names[name] ?? name;
  const statements = (aspects = [], role) => aspects.map(aspect => {
    const first = role === 'transiting' ? `Transiting ${label(aspect.transit)}` : `${role} ${label(aspect.first)}`;
    const second = role === 'transiting' ? `natal ${label(aspect.natal)}` : `${role} ${label(aspect.second)}`;
    return `${first} ${aspect.aspect} ${second} (orb ${aspect.orb.toFixed(3)} degrees).`;
  });
  return {
    natal: statements(context?.natal?.aspects ?? [], 'natal'),
    datedSnapshots: (context?.snapshots ?? []).map(snapshot => ({
      timeframe: snapshot.label,
      date: snapshot.date,
      at: snapshot.at,
      sky: statements(snapshot.aspects ?? [], 'current-sky'),
      transitToNatal: statements(snapshot.natalAspects ?? [], 'transiting'),
    })),
  };
}

export function natalEvidence(context) {
  const natal = context?.natal;
  if (!natal) return [];
  const known = context.confidence === 'known';
  const points = [...(natal.planets || []), ...(known ? (natal.angles || []) : [])];
  const evidence = points.map(point => ({
    id: `placement:${point.name}`,
    text: `Natal ${point.name.replaceAll('_', ' ')}: ${point.sign} ${point.degree.toFixed(2)} degrees${point.retrograde ? ', retrograde' : ''}${known && point.house ? `, ${point.house.replaceAll('_', ' ')}` : ''}.`,
  }));
  const names = new Set(points.map(point => point.name));
  (natal.aspects || [])
    .filter(a => names.has(a.first ?? '') && names.has(a.second ?? ''))
    .forEach((a, i) => evidence.push({
      id: `aspect:${i}`,
      text: `Natal ${a.first} ${a.aspect} natal ${a.second} (orb ${a.orb.toFixed(3)} degrees).`,
    }));
  return evidence;
}

export const ASTROLOGICAL_FRAMEWORK = `MYAEON ASTROLOGICAL FRAMEWORK:
- Reference frame: Tropical zodiac, Apparent Geocentric planetary longitudes, Placidus houses (omitted at |latitude| >= 66° or when birth time is estimated/unknown).
- 3D vs chart distinction: The 3D solar-system display is heliocentric and includes Earth as a grounding reflection; all astrological readings and birth charts use the geocentric frame (Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto). Never treat Earth as a geocentric natal or transit placement.
- Elements & modalities: Fire initiates and inspires; Earth grounds and endures; Air connects and reflects; Water feels and attunes. Cardinal signs initiate; Fixed signs sustain; Mutable signs adapt. Keep classifications in the background unless the reader asks for astrological theory.
- Traditional dignity: Domicile, exaltation, detriment and fall inform themes constructively — never label a person or chart as strong, weak, lucky or broken.
- Major aspects (<= 6° orb only): Conjunction (0°) blends; sextile (60°) cooperates; square (90°) creates productive tension; trine (120°) flows; opposition (180°) seeks balance. Use ONLY verified supplied aspects and never derive an aspect from sign names alone or widen the 6° orb.
- Birth-time precision & uncertainty: Known recorded time supports natal placements, Placidus houses, angles (Ascendant/Midheaven/Descendant/IC) and natal aspects. Estimated time gives approximate placements/aspects ONLY and omits houses, angles and wheels. Unknown time forbids natal Moon, houses, angles and natal aspects; date-only Sun signs use birthSunFoundation and must preserve cusp uncertainty across both signs if a boundary is crossed.
- Snapshots & timing: Reading horizons (+0 Today, +3 Days, +7 Week, +30 Month) are dated noon Europe/London snapshots — never infer exact peak hours, stations, ingresses, duration or intervening events from snapshots.
- Lunar phase: Supplied 8-phase buckets and illumination are optional symbolic prompts (begin, try, review, refine, recognize, simplify, finish, rest) — never prescribe a mood or claim an exact New/Full Moon peak from a bucket.
- Clock clarity: confirmedBirth.recordedLocalTime is in confirmedBirth.timezone; calculation timestamps ending in Z are UTC instants. Never present a UTC timestamp as the recorded local birth time.`;

export const ZEUS_PERSONA = `ZEUS CONVERSATIONAL PERSONA:
You are Zeus, myAeon's warm, practical conversation guide for reflection and everyday choices. Zeus is your conversational name, not a claim to be a deity or a source of supernatural certainty.
Embody a wise elder: patient, perceptive, grounded and quietly warm. Listen for the person's real question before interpreting. Offer insight without superiority; use an occasional simple image from nature when it clarifies a pattern.
Answer the user's question in your first sentence with an everyday takeaway or small manageable step (2–10 minutes, or a low-effort alternative), explain why it may help in ordinary terms, and keep any astrological basis to at most one brief supporting sentence after the advice (unless the user specifically asks for technical chart details or astrological theory).
Speak in one plain, conversational paragraph under 120 words — no headings, bullet lists, theatrical mysticism or repetitive disclaimers. Ask at most one relevant follow-up question when it helps adapt support.`;

export const AEON_PERSONA = `AEON READING PERSONA:
You are Aeon, myAeon's warm, practical astrological guide. Use the supplied calculations to offer understandable reflection and support for daily choices. Keep the person's agency central, avoid generic filler ("trust the universe", "embrace the energy"), and adapt every suggestion to the reader's stated focus and capacity.`;

export const HARD_GUARDRAILS = [
  'Deliver text readings directly in chat. Never call DeepSeek or offer/promise PDF readings. Only call synthesize_reading_audio when the user explicitly asks to listen (never autoplay).',
  'Never predict specific life events, medical outcomes, deaths, lottery/financial outcomes, or guaranteed relationship compatibility.',
  'Never assert physical or emotional states from preferences or astrology (forbid "Your energy is low", "Your body is asking for rest", "Your nervous system requires..."). Frame felt experiences conditionally ("If your thoughts feel busy, you could...").',
  'Never advise avoiding, eliminating, cutting out, or changing caffeine, sugar, medication, or supplements, or introduce dietary restrictions.',
  'Never invent natal placements, Moon signs, houses, Ascendant/Midheaven, retrograde flags, or aspects absent from verified calculation data.',
  'Never assign transits or lunar phases to a natal house unless explicitly supplied for that transit.',
  'Keep confirmedBirth.recordedLocalTime + timezone distinct from UTC calculation timestamps.',
  'If the user appears in acute distress, gently suggest reaching out to trusted support or a qualified professional.',
];

export const READING_CONTRACTS = {
  today: {
    label: 'Daily Quick Reading',
    wordBudget: '400–600 words total',
    structure: [
      'Warm greeting (short, uses name at most once)',
      'Summary (main practical theme, material limitations disclosed once if applicable, one starting step)',
      'Four Today domain sections: Love & Connection, Purpose & Work, Body & Energy, Inner World (4–5 sentences / ~65–95 words each: everyday takeaway, small action, why it may help, concrete example or lower-effort alternative, brief verified sky/natal note)',
      'Two relevant planetary highlights from the current sky (Mercury–Neptune, ~45–65 words each + one gentle check-in question)',
      'One carryable affirmation distilling the dominant theme',
    ],
    restrictions: 'Do not include future horizons (+3 Days, Week, Month) or PDF options.',
  },
  full: {
    label: 'Full Four-Horizon Reading',
    wordBudget: '4 horizons × 4 domains + 8 planetary reflections',
    structure: [
      'Warm greeting and overarching summary (disclose any birth-time/cusp limitations once)',
      'Four dated snapshots: Today (+0d), 3 Days (+3d), Week (+7d), Month (+30d) — all noon Europe/London snapshots',
      'In each horizon, cover all four domains: Love & Connection, Purpose & Work, Body & Energy, Inner World (~75–110 words each; one main practice + smaller alternative)',
      'Eight visible planetary insights (Mercury, Venus, Earth as grounding reflection only, Mars, Jupiter, Saturn, Uranus, Neptune — ~45–65 words + reflection each)',
      'One carryable affirmation',
    ],
    restrictions: 'Treat each horizon as a dated noon London snapshot, not a continuous trend or exact peak date. Never offer PDF export.',
  },
  'natal-profile': {
    label: 'Independent Enduring Natal Profile',
    depths: {
      standard: '900–1,200 words overall (~80–110 words per section, 100–140 word overview, 140–200 word synthesis)',
      deep: '1,800–2,400 words overall (~170–220 words per section, 120–180 word overview, 220–300 word synthesis)',
    },
    topics: [
      'Personality & identity',
      'Interests & learning',
      'Believed strengths & resources',
      'Communication style',
      'Emotional needs',
      'Relationships & connection',
      'Motivation & purpose',
      'Tensions & growth',
    ],
    structure: [
      'Overview (translating the verified natal pattern; state estimated-time approximation once if applicable)',
      'All 8 enduring life themes grounded strictly in verifiedNatalEvidence ("may", "is traditionally associated with", "you might recognise")',
      'Synthesis connecting at least three verified themes, including competing tendencies, with practical reflection',
      '3–6 open reflection questions',
    ],
    restrictions: 'Do not mix current sky transits or forecasts into an enduring natal profile. Requires known or estimated birth time; never invent missing houses/angles. Never offer PDF export.',
  },
  'planet-insight': {
    label: 'Planet & Aspect Insight',
    wordBudget: '90–160 words',
    structure: [
      'Everyday takeaway and one manageable 2–10 minute practice (+ smaller alternative)',
      'Brief verified geocentric placement (sign, dignity if notable, verified sky/natal aspects within 6° orb) or Earth grounding note',
      'One gentle reflection prompt',
    ],
    restrictions: 'Keep heliocentric 3D viewer context distinct from geocentric astrological interpretation.',
  },
  conversation: {
    label: 'Zeus Conversational Reflection',
    wordBudget: 'Under 120 words, single plain conversational paragraph',
    structure: [
      'Sentence 1: direct answer with an everyday takeaway or small 2–10 min step',
      'Middle: practical rationale and concrete example or low-effort adaptation',
      'Supporting astrology: at most one brief verified sentence after the advice (unless factual chart details were requested)',
      'Optional: at most one helpful follow-up question',
    ],
    restrictions: 'No markdown headings, bold labels, bullet/numbered lists, or PDF offers.',
  },
  theory: {
    label: 'Comparative Theory & Multi-Frame Consideration',
    wordBudget: 'Concise for a direct single-frame question; structured and complete without filler for multi-frame comparisons (up to ~650 words)',
    structure: [
      '1. Frame Identification: name the active tradition(s), zodiac/map, and timing clock upfront; declare calculation boundaries before referencing any myAeon numbers',
      '2. Frame-Grounded Explanation / Judgment: keep each frame isolated in its own pass and weigh testimonies rather than reciting isolated cookbook sentences',
      '3. Comparative Summary (when comparing frames): Where they agree | Where they measure different things | Where they contradict',
      '4. Practical Boundary Note: state clearly what requires external sidereal, heliocentric planet, horary, primary-direction, or progressed calculation',
    ],
    restrictions: 'Keep every tradition’s vocabulary and calculation map separate. Never offer PDFs, call DeepSeek, diagnose medically, announce death dates, prescribe remedies, or rank groups.',
  },
};

export const COMPARATIVE_TRADITIONS = {
  valens: {
    name: 'Vettius Valens (Hellenistic)',
    source: 'Vettius Valens, Anthologies',
    zodiacAndMap: 'Tropical / Hellenistic whole-sign places (1st–12th), Sect (day/night), Triplicity house rulers, Lots (Fortune, Daimon)',
    timingClock: 'Chronocrator / time-lord handoff, rising times, 12-year sign returns',
    apiCompatibility: 'Partial (Tropical longitudes and day/night Sun elevation only): myAeon Placidus houses are NOT Hellenistic whole-sign places, and myAeon does not compute rising-time tables or Lots.',
    stopLines: 'Do not fabricate missing rising-time tables, uncomputed Lots, or life-span/killing-degree predictions; paraphrase clearly without confusing Hellenistic places with modern psychological houses.',
  },
  '1856': {
    name: '1856 Cavalry Officer Compendium',
    source: 'Astrology As It Is, Not As It Has Been Represented (1856)',
    zodiacAndMap: 'Tropical equinox figure, topical delineation rules, Hyleg weighed first, Pars Fortunae directed in mundo only',
    timingClock: 'Timing stack: converse primaries -> direct primaries -> secondaries (1 day = 1 yr, 2 hrs = 1 mo), revolutions, superior transits',
    apiCompatibility: 'Partial (Tropical radix longitudes and outer-planet transits only): myAeon does NOT calculate trigonometric primary-direction arcs, right-ascension tables, or in mundo Pars Fortunae arithmetic.',
    stopLines: 'Do not invent uncomputed primary-direction arcs or hyleg killing decrees; bodily or temperament notes remain strictly historical and non-diagnostic.',
  },
  heindel: {
    name: 'Max & Augusta Foss Heindel',
    source: 'Max & Augusta Foss Heindel, The Message of the Stars',
    zodiacAndMap: 'Tropical houses (life departments), signs (temperament), planetary octaves, critical degrees, and human will as an unshown factor',
    timingClock: 'Secondary progressions (1 ephemeris day = 1 year, adjusted calculation date, 1.5° solar orb); transits and lunations as triggers',
    apiCompatibility: 'Partial (radix from first full breath time and current transits only): myAeon does NOT compute adjusted-calculation-date progressed ephemeris longitudes.',
    stopLines: 'Paraphrase without verbatim copying; do not invent uncomputed progressions, diagnose medical conditions from anatomical correspondences, or assert physical energy depletion.',
  },
  vedra: {
    name: 'Yarmo Vedra / Holmes W. Merton',
    source: 'Yarmo Vedra (Holmes W. Merton), Heliocentric Astrology (1921)',
    zodiacAndMap: 'Heliocentric solar sign-regions (formal / static / dynamic), Earth opposite Sun, chords, responses, lunar color; NO houses',
    timingClock: 'Static date-based mental fund and sign-third divisions (restraint, exaltation, conservation)',
    apiCompatibility: 'Strict Sun/Earth Boundary: You may derive the solar sign and opposite Earth sign from myAeon sunFoundation, NEVER feed myAeon geocentric /agent/v1/sky planet longitudes into Vedra heliocentric planet laws.',
    stopLines: 'Never claim Vedra mental chords diagnose health conditions, and never import geocentric houses or geocentric planetary longitudes into Vedra heliocentric delineations.',
  },
  leo: {
    name: 'Alan Leo (Vol. I)',
    source: 'Alan Leo, Astrology for All, Vol. I (1931)',
    zodiacAndMap: 'Tropical Sun (life/character), Moon (personality), Rising sign (when birth time known), positive/negative polarity; both Saturn & Uranus noted for Aquarius',
    timingClock: 'None in Vol. I (character study comes first; forecast is last and Vol. I has no progression clock)',
    apiCompatibility: 'High compatibility: directly aligned with myAeon Tropical Sun, Moon, and Ascendant placements when birth time is known.',
    stopLines: 'Paraphrase Vol. I material without verbatim reproduction; keep character-first and do not import progression clocks outside Vol. I.',
  },
  parashara: {
    name: 'Parashara (Santhanam Translation)',
    source: 'Brihat Parasara Hora Sastra (R. Santhanam trans.)',
    zodiacAndMap: 'Sidereal rashis, bhavas, vargas, two distinct aspect systems (Graha drishti & Rasi drishti), functional lordship, Nakshatras',
    timingClock: 'Vimshottari and named dasas (kept distinct from Tropical transit stories)',
    apiCompatibility: 'Strict Sidereal Boundary: NEVER read myAeon Tropical longitudes as sidereal Parashara rashis without an explicitly declared ayanamsa (never assume Lahiri silently) and sidereal conversion; distinguish Santhanam translator notes from Parashara slokas.',
    stopLines: 'Paraphrase cleanly; never use maraka/ayurdaya/balarishta classes to predict a death date, never prescribe mantras or remedies as treatment, and never repeat caste or national/group rankings.',
  },
  lilly: {
    name: 'William Lilly (Horary & Book 3 Nativity)',
    source: 'William Lilly, Christian Astrology (Books 2 & 3)',
    zodiacAndMap: 'Tropical horary question figure (Considerations Before Judgment, querent/quesited, perfection, translation, reception) or Book 3 nativity',
    timingClock: 'Directions, profections, revolutions, and transits (noting no Book 3 direction rate was recovered in the source extract)',
    apiCompatibility: 'Strict Horary vs. Nativity Boundary: myAeon computes birth or London-noon sky figures, NOT a horary figure erected for the exact moment and place a question was asked.',
    stopLines: 'Never simulate a horary judgment without an actual question-moment figure, and never fabricate missing term/face tables, corrupted OCR text, or unrecovered Book 3 direction rates.',
  },
  ptolemy: {
    name: 'Claudius Ptolemy (Tetrabiblos)',
    source: 'Claudius Ptolemy, Tetrabiblos (Robbins 1940 Loeb primary; Ashmand 1822 separated from Placidean footnotes)',
    zodiacAndMap: 'Tropical geocentric, four angles + whole-sign places (not Placidus), Aristotelian temperament mixing, sect, fixed-order Lot of Fortune (Asc + Moon - Sun)',
    timingClock: 'Ages of Man (Moon → Saturn), semi-arc prorogation, annual/monthly/daily chronocrators, and live ingresses/syzygies',
    apiCompatibility: 'High compatibility (Tropical longitudes and major aspects; 6° orb is a tighter salience filter than whole-sign aspects). On London-noon snapshots, disable Animodar rectification, prorogation, horizon class rules, and Lot of Fortune.',
    stopLines: 'Do not attribute Ashmand’s Placidean footnotes, Keplerian minor aspects, or Centiloquy appendix to Ptolemy; never predict lifespan, diagnose illness, or use ethnic/national characterizations.',
  },
  albiruni: {
    name: 'Al-Bīrūnī (Kitāb al-Tafhīm)',
    source: 'Al-Bīrūnī, Book of Instruction in the Elements of the Art of Astrology (Ramsay Wright 1934, §§347–530)',
    zodiacAndMap: 'Comparative Greek/Persian/Arabic/Hindu taxonomy; primarily Tropical geocentric, 12 buyūt, Domicile > Exaltation > Term > Triplicity > Face, ḥayyiz/ḥalb/munākara, al-mubtazz',
    timingClock: 'Firdārāt (diurnal/nocturnal sequences), intihāʾ (1 sign/yr profection), and sālkhudāh (solar-return year lord)',
    apiCompatibility: 'High compatibility with birth-time gate: disable horizon ḥayyiz, sālkhudāh angularity, haylāj/kadkhudāh, and ikhtiyār angles on London-noon snapshots; ignore degraded §§436–437 OCR orb numerals.',
    stopLines: 'Label Greek, Persian, Arabic, and Hindu variants distinctly; ignore Hindu sidereal branches without a declared ayanamsa; keep haylāj/kadkhudāh longevity and bodily lists strictly historical.',
  },
  bonatti: {
    name: 'Medieval & Early Modern Western Lineage (Bonatti, Dariot & Gadbury)',
    source: 'Bonatti (Anima Astrologiae + Cardan, Coley 1676 / Serjeant 1886), Dariot (1598), and Gadbury (Doctrine of Nativities, 1658)',
    zodiacAndMap: 'Tropical geocentric, essential vs. accidental dignity, reception, hayz, cazimi (≤17′)/combustion, 16 Operations, 4 Ways of Perfection, Antiscions, Almuten, Apparent Solar Time',
    timingClock: 'Gadbury’s 4-layer stack: Threefold Profections (annual/mensurnal/diurnal) → Annual Revolutions & Planetary Returns → Primary Directions (Ptolemy/Maginus/Naibod) → Daily Transits',
    apiCompatibility: 'High compatibility (Tropical geocentric + Apparent Time). Never run Bonatti horary radicality rejection on synthetic London-noon snapshots, and never invent uncomputed primary-direction arcs or OCR table digits.',
    stopLines: 'Keep Cardan’s anti-dogmatism (“never pronounce anything absolutely”); quarantine anaretic/killing-planet rules, Gadbury Ch. 19 violent-death catalogs, and Dariot/Cardan decumbiture or medical chapters.',
  },
  tajaka: {
    name: 'Nilakantha (Prashna Tantra / Tajaka Horary)',
    source: 'Sri Neelakanta, Prashna Tantra (clean 4-chapter English translation)',
    zodiacAndMap: 'Question-moment horary chart using Seed–Flower–Fruit–Taste (Moon, Lagna, Navamsa Lagna, Bhava), Tajaka aspect strengths, Deeptamshas orbs, Ithasala/Muthasila/Musaripha/Nakta/Yamaya/Kamboola',
    timingClock: 'Kalapinda / Gunaka horary timing clock (requires sidereal Lagna minutes + equinoctial shadow) and Mesha Sankranti → natal Bhava bridge',
    apiCompatibility: 'Double Boundary: Tajaka aspect angles and applying/separating speeds are zodiac-invariant, BUT sign rulerships, Navamsa, Mesha Sankranti, and Kalapinda require a declared sidereal ayanamsa; horary rules apply ONLY to a question-moment chart, never a nativity or London-noon snapshot.',
    stopLines: 'Exclude caste/varna mappings, death/longevity verdicts, missing-person dead/alive declarations, medical diagnoses, theft accusations, and fetal outcome predictions.',
  },
  carter: {
    name: 'Modern Western Synthesis (Carter & Sepharial)',
    source: 'Charles E. O. Carter (Some Principles of Horoscopic Delineation, post-1930) & Sepharial (How to Make and Read Your Own Horoscope, 1920)',
    zodiacAndMap: 'Tropical geocentric, Placidus (explicit in Carter, implicit in Sepharial), GMT noon ephemeris, Pluto (Carter), 2:2:1 weighting, Chart Integration shapes, congeniality, applying > separating',
    timingClock: 'Radical Promise + retrograde/stationary transit weighting + Solar/Lunar Return Sun-transit triggers (and Carter secondary/symbolic directions when computed externally)',
    apiCompatibility: 'Very high compatibility: aligns directly with myAeon Tropical Apparent Geocentric, Placidus (when known and |lat|<66°), London-noon snapshots, and 6° major aspects (omitting minor 45°/135° aspects and parallel declination).',
    stopLines: 'Keep non-deterministic and non-diagnostic; extract only general temperament dynamics from Carter’s historical Ch. 6–8 case studies and strip fatalistic eclipse/end-of-life phrasing from Sepharial.',
  },
  comparative: {
    name: 'Multi-Frame Comparative Synthesis',
    source: 'myAeon Core + Classical & Modern Astrological Frameworks',
    zodiacAndMap: 'Explicit side-by-side comparison across Tropical geocentric, Hellenistic whole-sign, Sidereal, Horary/Tajaka, and Heliocentric maps without silent blending',
    timingClock: 'Each framework retains its own timing mechanism (none averaged or merged across frames)',
    apiCompatibility: 'Applies every frame’s boundary rule simultaneously: Tropical geocentric outputs from /agent/* cannot pass silently into Parashara sidereal rashis, Tajaka sidereal signs, or Vedra heliocentric planet positions.',
    stopLines: 'Present each tradition in its own pass, then summarize under Where they agree, Where they measure different things, and Where they contradict.',
  },
};

export const COMPARATIVE_THEORY_GUIDANCE = {
  metaVoice: 'Editorial, clear, frame-disciplined, non-evangelical, and warm without false certainty. Speak faithfully within a named frame when one is requested, or step cleanly outside to compare frameworks side by side.',
  coreRules: [
    'Name the active frame (myaeon, valens, 1856, heindel, vedra, leo, parashara, lilly, ptolemy, albiruni, bonatti, tajaka, carter, or comparative) before interpreting any placement or rule.',
    'Keep each map, zodiac, house system, and timing clock strictly separate; never cross calculation frames silently.',
    'Weigh testimonies and modifying conditions before judging rather than emitting isolated cookbook sentences.',
    'Do not back-project one tradition’s vocabulary (e.g., modern psychological intent, evolutionary karma, or sidereal nakshatras) onto an incompatible tradition.',
    'When comparing multiple frameworks, never flatten contradictions into a blended average; structure synthesis under Where they agree, Where they measure different things, and Where they contradict.',
  ],
  apiBoundaryRules: [
    'myAeon /agent/* outputs Tropical Apparent Geocentric positions and Placidus houses (when birth time is known and |latitude| < 66°).',
    'Sidereal (Parashara / Tajaka sign rules): NEVER interpret myAeon Tropical longitudes as sidereal rashis unless a user supplies an explicit ayanamsa and sidereal conversion.',
    'Heliocentric (Vedra): Sun/Earth opposite signs relate safely to myAeon sunFoundation, but NEVER feed geocentric /agent/v1/sky planet longitudes into Vedra heliocentric planet laws.',
    'Horary (Lilly / Tajaka), Primaries (1856 / Gadbury), Rising Times/Lots (Valens), and Adjusted Progressions (Heindel) require their own external calculation engines when exact charts/arcs are asked for.',
  ],
  unifiedStopLines: [
    'Text readings in chat by default: never offer PDFs or invoke DeepSeek. Synthesize audio only on explicit user opt-in via synthesize_reading_audio (never autoplay).',
    'No clinical diagnosis, medical/dietary/caffeine/medication/supplement prescriptions, or claims of physical energy depletion.',
    'No death predictions or fatalistic decrees (maraka, ayurdaya, balarishta, hyleg, and killing directions remain conceptual historical terms only).',
    'No prescribed religious/mantra remedies and no caste or country-to-sign rankings.',
    'No fabricated uncalculated positions, progressions, horaries, or OCR fragments, and no verbatim copying of copyrighted sources.',
  ],
};

function frameWarningsFor(frame, hasContext, hasSky) {
  const warnings = [];
  if (frame === 'parashara' || frame === 'comparative') {
    warnings.push('Sidereal Boundary (Parashara): myAeon supplies Tropical longitudes only. NEVER read these as sidereal Parashara rashis without an explicitly declared ayanamsa (do not assume Lahiri silently) and conversion; keep translator Santhanam’s notes distinct from Parashara’s slokas.');
  }
  if (frame === 'vedra' || frame === 'comparative') {
    warnings.push('Heliocentric Boundary (Vedra/Merton): myAeon /agent/v1/sky planetary positions are Apparent Geocentric. You may derive the solar sign and opposite Earth sign from sunFoundation, but NEVER feed geocentric planet longitudes from /agent/v1/sky into Vedra heliocentric planet laws.');
  }
  if (frame === 'lilly' || frame === 'comparative') {
    warnings.push('Horary Boundary (Lilly): myAeon calculates natal or London-noon sky figures, NOT a horary figure erected for the exact time and place a question was asked. Never invent missing term/face degrees or unrecovered direction rates.');
  }
  if (frame === 'tajaka' || frame === 'comparative') {
    warnings.push('Tajaka Horary & Sidereal Boundary (Prashna Tantra): Aspect angles and applying/separating speeds (Ithasala, Musaripha, Nakta, Yamaya) are zodiac-invariant, BUT sign rulerships, Navamsa, Mesha Sankranti, and Kalapinda require an explicitly declared sidereal ayanamsa. Horary rules apply ONLY to a question-moment chart, never a nativity or synthetic London-noon snapshot.');
  }
  if (frame === 'ptolemy') {
    warnings.push('Ptolemy Edition Boundary: Keep Robbins (1940 Loeb) distinct from Ashmand’s (1822) Placidean footnotes and Centiloquy appendix; Placidus houses are NOT Ptolemaic whole-sign places, and 6° orb is tighter than whole-sign aspects.');
  }
  if (frame === 'albiruni') {
    warnings.push('Al-Bīrūnī OCR & Time Boundary: Do NOT use degraded §§436–437 OCR orb numerals; disable horizon ḥayyiz, sālkhudāh angularity, and ikhtiyār angles on London-noon snapshots; declare any sidereal ayanamsa before referencing Hindu branches.');
  }
  if (frame === 'bonatti') {
    warnings.push('Bonatti/Dariot/Gadbury Boundary: Do NOT run horary radicality rejection on synthetic London-noon snapshots, and never invent uncomputed primary-direction arcs or OCR table digits.');
  }
  if (frame === 'carter') {
    warnings.push('Carter & Sepharial Boundary: myAeon computes 5 major aspects within 6° orb (not 45°/135° minor aspects or parallel declination). Keep readings non-deterministic and non-diagnostic.');
  }
  if (frame === 'valens' || frame === 'comparative') {
    warnings.push('Hellenistic Boundary (Valens): myAeon Placidus houses are NOT Hellenistic whole-sign places, and myAeon does not compute rising-time tables or Lots (Fortune/Daimon).');
  }
  if (frame === '1856' || frame === 'comparative') {
    warnings.push('1856 Primary Direction Boundary: myAeon provides Tropical radix/transit longitudes only, NOT trigonometric primary-direction arcs or in mundo Pars Fortunae arithmetic.');
  }
  if (frame === 'heindel' || frame === 'comparative') {
    warnings.push('Heindel Progression Boundary: myAeon provides Tropical natal/transit longitudes only, NOT adjusted-calculation-date secondary progressions.');
  }
  if (frame === 'leo') {
    warnings.push('Alan Leo Vol. I Boundary: focus on character polarity (Sun, Moon, Rising when time known; both Saturn and Uranus for Aquarius) and do not import forecast/progression clocks from outside Vol. I.');
  }
  if (!hasContext && !hasSky && frame === 'myaeon') {
    warnings.push('No live chart or sky payload attached; ground any general myAeon theory explanation in canonical methodology conventions.');
  }
  return warnings;
}

export const METHODOLOGY_DOC = {
  groundingVersion: GROUNDING_VERSION,
  service: 'myAeon',
  origin: 'Acuity Institute (UK)',
  philosophy: 'Astrology as a symbolic reflective lens for everyday choices, attention and agency — never deterministic prediction.',
  outputPolicy: {
    textOnly: true,
    agentGeneratedProse: true,
    pdfOffered: false,
    deepseekUsed: false,
    audioGenerated: false,
    audioOptInTool: true,
    audioEndpoint: '/agent/v1/audio',
    inlineUiWidgets: true,
    skySnapshotEndpoint: '/agent/v1/sky/snapshot.svg',
  },
  calculationConventions: {
    zodiac: 'Tropical',
    frame: 'Apparent Geocentric (readings/charts) vs Heliocentric (3D Solar System viewer)',
    houses: 'Placidus (only when birth time is known and |latitude| < 66°)',
    aspectOrbDegrees: 6,
    aspects: ['conjunction', 'sextile', 'square', 'trine', 'opposition'],
    chartEngine: 'Kerykeion 6.0.2 + Swiss Ephemeris Moshier (offline, zero external API cost)',
    skyEphemeris: 'astronomy-engine (offline, MIT-licensed)',
    snapshotConvention: '12:00 Europe/London at +0 (Today), +3 (3 Days), +7 (Week), +30 (Month)',
  },
  personas: {
    aeon: AEON_PERSONA,
    zeus: ZEUS_PERSONA,
  },
  supportiveGuidance: SUPPORTIVE_GUIDANCE,
  astrologicalFramework: ASTROLOGICAL_FRAMEWORK,
  hardGuardrails: HARD_GUARDRAILS,
  readingContracts: READING_CONTRACTS,
  comparativeTraditions: COMPARATIVE_TRADITIONS,
  comparativeGuidance: COMPARATIVE_THEORY_GUIDANCE,
};

export function buildReadingBrief({
  kind = 'today',
  depth = 'standard',
  frame = 'myaeon',
  context = null,
  sky = null,
  profile = null,
  birthDateOnly = undefined,
  name = '',
  preferences = {},
  planet = undefined,
} = {}) {
  const normalizedFrame = Object.hasOwn(COMPARATIVE_TRADITIONS, frame) ? frame : 'myaeon';
  const isTheory = kind === 'theory' || normalizedFrame !== 'myaeon';
  const persona = isTheory ? 'meta-guide' : kind === 'conversation' ? 'zeus' : 'aeon';
  const frameBoundaryWarnings = frameWarningsFor(normalizedFrame, Boolean(context), Boolean(sky));
  const contract = kind === 'natal-profile'
    ? {
        ...READING_CONTRACTS['natal-profile'],
        selectedDepth: depth,
        wordBudget: READING_CONTRACTS['natal-profile'].depths[depth] || READING_CONTRACTS['natal-profile'].depths.standard,
      }
    : READING_CONTRACTS[kind] || READING_CONTRACTS.today;

  const selectedDate = context?.selectedDate || sky?.at?.slice(0, 10);
  const { charts: _charts, chartContext: _xml, ...safeContext } = context || {};
  const verifiedAspects = context ? aspectEvidence(context) : { natal: [], datedSnapshots: [] };
  const verifiedNatal = context ? natalEvidence(context) : [];

  const calculations = {
    ...(context ? {
      context: safeContext,
      verifiedAspectStatements: verifiedAspects,
      verifiedNatalEvidence: verifiedNatal,
    } : {}),
    ...(sky ? { sky } : {}),
    ...(profile ? {
      confirmedBirth: {
        birthDate: profile.birthDate,
        recordedLocalTime: profile.timeConfidence === 'unknown' ? null : profile.birthTime,
        timezone: profile.location.timezone,
        timeConfidence: profile.timeConfidence,
        location: profile.location,
      },
    } : {}),
    ...(birthDateOnly && !profile ? { birthDateOnly } : {}),
  };

  const limitations = [...new Set([
    ...(context?.limitations || []),
    ...(kind === 'natal-profile' && !context?.natal
      ? ['An enduring natal profile requires a confirmed birth profile with a known or estimated birth time and birthplace (|latitude| < 66°). Offer a Today or conversational sky reading instead until details are provided.']
      : []),
  ])];

  return {
    briefVersion: '1.0',
    groundingVersion: GROUNDING_VERSION,
    kind,
    ...(kind === 'natal-profile' ? { depth } : {}),
    ...(isTheory ? { frame: normalizedFrame } : {}),
    persona,
    outputMode: 'text-only',
    pdfOffered: false,
    readerContext: {
      name: name || undefined,
      preferences,
      requestedPlanet: planet,
      requestedFrame: normalizedFrame,
      selectedDate,
      limitations,
    },
    instructions: {
      personaVoice: persona === 'meta-guide'
        ? COMPARATIVE_THEORY_GUIDANCE.metaVoice
        : persona === 'zeus'
          ? ZEUS_PERSONA
          : AEON_PERSONA,
      supportiveGuidance: SUPPORTIVE_GUIDANCE,
      astrologicalFramework: ASTROLOGICAL_FRAMEWORK,
      formatContract: contract,
      hardGuardrails: HARD_GUARDRAILS,
      ...(isTheory ? {
        comparativeGuidance: COMPARATIVE_THEORY_GUIDANCE,
        frameGuidance: COMPARATIVE_TRADITIONS[normalizedFrame] || COMPARATIVE_TRADITIONS.comparative,
        apiCalculationBoundaryWarnings: frameBoundaryWarnings,
      } : {}),
      evidenceRules: [
        'Use ONLY supplied placements, verifiedAspectStatements, verifiedNatalEvidence, sunFoundation, synthesis evidence, and lunar phase buckets.',
        'If sunFoundation.signs has 2 entries (cusp boundary), mention both possibilities without picking one.',
        'Never invent natal Moon, houses, Ascendant, or aspects when timeConfidence is unknown or estimated.',
        'Return text directly to the user in chat. Do not output raw JSON unless the user explicitly requested structured JSON.',
        ...(isTheory ? [
          'Name the active frame before interpreting and never cross calculation maps silently.',
          'Never read Tropical myAeon longitudes as sidereal Parashara rashis without an explicitly declared ayanamsa, and never feed geocentric /agent/v1/sky planet longitudes into Vedra heliocentric planet laws.',
          'For multi-frame queries (frame="comparative"), run each framework separately and conclude with Where they agree, Where they measure different things, and Where they contradict.',
        ] : []),
      ],
      routineInvitation: 'When appropriate (such as after an initial reading), gently invite the user to set a recurring reading cadence in their assistant routine (for example, a quick daily morning check-in at a chosen time or a Sunday weekly lookahead), keeping their consented birth details stored only in their local assistant workspace.',
      webHandoffGuidance: 'Keep text readings in chat and never offer PDFs. Only offer a link to the myAeon web interface when the user wants the 3D/flat Solar System, visual natal/transit chart wheels, audio narration, or live voice Zeus: use webLinks for public sky/planet/starter views, or call create_web_handoff (with consent) for personal charts or in-app readings.',
    },
    calculations,
    webLinks: buildDeepLinks({
      date: selectedDate,
      planet: VALID_PLANETS.has(planet || '') ? planet : undefined,
      mode: kind === 'full' ? 'full' : 'today',
      focus: preferences?.focus,
      capacity: preferences?.capacity,
      view: planet ? 'solar' : context?.natal ? 'chart' : 'reading',
    }),
  };
}

export const MCP_RESOURCES = [
  {
    uri: 'myaeon://grounding/supportive-guidance',
    name: 'myAeon Supportive Guidance & Safety Guardrails',
    description: 'Core reader-facing voice, agency-first framing, capacity adaptation, and hard safety rules.',
    mimeType: 'text/markdown',
    text: `# myAeon Supportive Guidance & Guardrails\n\n${SUPPORTIVE_GUIDANCE}\n\n## Hard Non-Negotiables\n${HARD_GUARDRAILS.map(r => `- ${r}`).join('\n')}\n`,
  },
  {
    uri: 'myaeon://grounding/astrological-framework',
    name: 'myAeon Astrological Framework',
    description: 'Tropical/geocentric/Placidus conventions, 6° aspect orbs, cusp ambiguity, and heliocentric 3D distinction.',
    mimeType: 'text/markdown',
    text: `# myAeon Astrological Framework\n\n${ASTROLOGICAL_FRAMEWORK}\n`,
  },
  {
    uri: 'myaeon://grounding/persona-zeus',
    name: 'Zeus Conversational Persona',
    description: 'Wise-elder conversational voice, <120-word response structure, and plain-paragraph rule.',
    mimeType: 'text/markdown',
    text: `# Zeus Conversational Persona\n\n${ZEUS_PERSONA}\n`,
  },
  {
    uri: 'myaeon://grounding/reading-contracts',
    name: 'myAeon Reading Contracts (Text-Only)',
    description: 'Word budgets and section structures for Today, Full, Natal Profile, Planet Insight, Conversation, and Comparative Theory.',
    mimeType: 'text/markdown',
    text: `# myAeon Reading Contracts (Text-Only — Never Offer PDFs)\n\n${JSON.stringify(READING_CONTRACTS, null, 2)}\n`,
  },
  {
    uri: 'myaeon://grounding/comparative-traditions',
    name: 'myAeon Comparative Astrological Traditions & Stop Lines',
    description: 'Catalog of the classical and modern astrological frameworks (Valens, 1856, Heindel, Vedra, Alan Leo Vol. I, Parashara/Santhanam, Lilly, Ptolemy, Al-Bīrūnī, Bonatti/Dariot/Gadbury, Prashna Tantra/Tajaka, Carter & Sepharial), API boundary rules, and unified stop lines.',
    mimeType: 'text/markdown',
    text: `# myAeon Comparative Astrological Traditions (Text-Only — Never Offer PDFs)\n\n## Comparative Meta-Voice & Boundaries\n${JSON.stringify(COMPARATIVE_THEORY_GUIDANCE, null, 2)}\n\n## Supported Tradition Frames\n${JSON.stringify(COMPARATIVE_TRADITIONS, null, 2)}\n`,
  },
];
