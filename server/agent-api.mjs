import { createHash, timingSafeEqual } from 'node:crypto';
import {
  buildProtectedResourceMetadata,
  buildWwwAuthenticate,
  createAcuityValidator,
  extractCredential,
  PRM_PREFIX,
  readAuthSettings,
  ValidatorUnavailableError,
} from './acuity-auth.mjs';
import { z } from 'zod';
import { astrology, contextMetadata } from './astrology.mjs';
import { dateSchema, LONDON, localInstant, profileSchema } from './astrology-input.mjs';
import { AstrologyError } from './astrology-quota.mjs';
import { detailedSkyAt, sunLongitudeAt } from './sky.mjs';
import { searchLocations, LocationLookupError } from './locations.mjs';
import { usableGuidance } from './supportive-guidance.mjs';
import { createHandoff } from './handoff-store.mjs';
import {
  aspectEvidence,
  buildDeepLinks,
  buildReadingBrief,
  GROUNDING_VERSION,
  MCP_RESOURCES,
  METHODOLOGY_DOC,
  natalEvidence,
  publicOrigin,
} from './agent-grounding.mjs';
import { buildSkySnapshotSvg } from './sky-svg.mjs';
import {
  pngRendererAvailable,
  PngRenderError,
  renderSvgToPng,
  resolvePngWidth,
} from './svg-png.mjs';
import {
  audioServiceConfigured,
  cleanSpeechText,
  getReadingAudioConfig,
  MAX_AUDIO_SCRIPT_CHARS,
  ReadingAudioError,
  synthesizeAgentAudio,
} from './reading-audio.mjs';
import { defaultAudioStore, parseByteRange } from './audio-store.mjs';
import { getMcpUiResources, UI_URIS } from './mcp-apps.mjs';

const BODY_LIMIT_BYTES = 32_768;
const AUDIO_BODY_LIMIT_BYTES = 150_000;
const MAX_LIMIT_BUCKETS = 2000;
const DEFAULT_AUDIO_DAILY_CHARS = 40_000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MCP_SUPPORTED_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

const SIGNS = [
  { id: 'aries', name: 'Aries', symbol: '♈' },
  { id: 'taurus', name: 'Taurus', symbol: '♉' },
  { id: 'gemini', name: 'Gemini', symbol: '♊' },
  { id: 'cancer', name: 'Cancer', symbol: '♋' },
  { id: 'leo', name: 'Leo', symbol: '♌' },
  { id: 'virgo', name: 'Virgo', symbol: '♍' },
  { id: 'libra', name: 'Libra', symbol: '♎' },
  { id: 'scorpio', name: 'Scorpio', symbol: '♏' },
  { id: 'sagittarius', name: 'Sagittarius', symbol: '♐' },
  { id: 'capricorn', name: 'Capricorn', symbol: '♑' },
  { id: 'aquarius', name: 'Aquarius', symbol: '♒' },
  { id: 'pisces', name: 'Pisces', symbol: '♓' },
];

const PLANET_NAMES = {
  mercury: 'Mercury',
  venus: 'Venus',
  earth: 'Earth',
  mars: 'Mars',
  jupiter: 'Jupiter',
  saturn: 'Saturn',
  uranus: 'Uranus',
  neptune: 'Neptune',
};

const ALL_PLANET_IDS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'earth'];
const VISUAL_PLANET_IDS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const VALID_FRAMES = ['myaeon', 'comparative', 'valens', '1856', 'heindel', 'vedra', 'leo', 'parashara', 'lilly', 'ptolemy', 'albiruni', 'bonatti', 'tajaka', 'carter'];

const planetEnum = z.enum(ALL_PLANET_IDS);
const visualPlanetEnum = z.enum(VISUAL_PLANET_IDS);
const preferencesSchema = z.object({
  focus: z.enum(['connection', 'work', 'rest', 'inner']).optional(),
  capacity: z.enum(['low', 'steady', 'full']).optional(),
}).strict();

const chartInputSchema = z.object({
  birthProfile: profileSchema,
  date: dateSchema.optional(),
  horizons: z.boolean().optional().default(true),
  includeSvg: z.boolean().optional().default(false),
}).strict();

const briefInputSchema = z.object({
  kind: z.enum(['today', 'full', 'natal-profile', 'planet-insight', 'conversation', 'theory']).optional().default('today'),
  depth: z.enum(['standard', 'deep']).optional().default('standard'),
  frame: z.enum(VALID_FRAMES).optional().default('myaeon'),
  date: dateSchema.optional(),
  planet: planetEnum.optional(),
  name: z.string().trim().max(80).optional().default(''),
  preferences: preferencesSchema.optional().default({}),
  birthDate: dateSchema.optional(),
  birthProfile: profileSchema.optional(),
}).strict();

const handoffReadingSchema = z.object({
  mode: z.enum(['today', 'full']).optional().default('today'),
  sunSign: z.object({
    id: z.string().trim().min(1).max(30),
    name: z.string().trim().min(1).max(40),
    symbol: z.string().trim().max(10).optional().default('✦'),
  }).optional(),
  greeting: z.string().trim().min(1).max(400),
  summary: z.string().trim().min(1).max(1600),
  sections: z.array(z.object({
    title: z.string().trim().min(1).max(120),
    timeframe: z.string().trim().min(1).max(40),
    body: z.string().trim().min(1).max(2400),
    evidenceIds: z.array(z.string().max(200)).max(5).optional(),
  }).strict()).min(1).max(16),
  planetInsights: z.array(z.object({
    id: visualPlanetEnum,
    name: z.string().trim().max(40).optional(),
    sign: z.string().trim().max(40).optional(),
    degree: z.number().finite().min(0).lt(360).optional(),
    title: z.string().trim().min(1).max(160),
    body: z.string().trim().min(1).max(1600),
    reflection: z.string().trim().max(500).optional().default(''),
  }).strict()).max(8).optional().default([]),
  affirmation: z.string().trim().min(1).max(600),
}).strict();

const handoffInputSchema = z.object({
  view: z.enum(['solar', 'chart', 'reading', 'zeus']).optional(),
  date: dateSchema.optional(),
  planet: visualPlanetEnum.optional(),
  flat: z.boolean().optional(),
  mode: z.enum(['today', 'full']).optional(),
  preferences: preferencesSchema.optional(),
  name: z.string().trim().max(80).optional(),
  birthProfile: profileSchema.optional(),
  reading: handoffReadingSchema.optional(),
}).strict();

const audioInputSchema = z.object({
  text: z.string().trim().min(20).max(MAX_AUDIO_SCRIPT_CHARS),
  title: z.string().trim().max(120).optional().default('myAeon Spoken Reading'),
  ambience: z.boolean().optional().default(true),
  includeTranscript: z.boolean().optional().default(true),
}).strict();

class ApiError extends Error {
  constructor(message, status = 400, headers = {}) {
    super(message);
    this.status = status;
    this.headers = headers;
  }
}

function londonToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: LONDON.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function sha256Buffer(value) {
  return createHash('sha256').update(value).digest();
}

function sha256Hex(value) {
  return createHash('sha256').update(value).digest('hex');
}

function signFromLongitude(lon) {
  const norm = ((lon % 360) + 360) % 360;
  return SIGNS[Math.floor(norm / 30) % 12];
}

function resolveSkyInstant({ date, at } = {}) {
  if (date && at) throw new ApiError('Provide either date or at, not both.', 400);
  if (date) {
    const valid = dateSchema.parse(date);
    return { instant: localInstant(valid, '12:00', LONDON.timezone), date: valid, basis: 'london-noon' };
  }
  if (at) {
    const parsed = new Date(at);
    if (!Number.isFinite(+parsed)) throw new ApiError('Invalid ISO timestamp for at.', 400);
    const isoDate = parsed.toISOString().slice(0, 10);
    if (isoDate < '1900-01-01' || isoDate > '2100-12-31') {
      throw new ApiError('Timestamp must fall between 1900-01-01 and 2100-12-31.', 400);
    }
    return { instant: parsed, date: isoDate, basis: 'exact-instant' };
  }
  const now = new Date();
  return { instant: now, date: londonToday(), basis: 'current-instant' };
}

function validateReadingGuardrails(reading) {
  const texts = [
    reading.greeting,
    reading.summary,
    reading.affirmation,
    ...reading.sections.map(s => s.body),
    ...(reading.planetInsights || []).flatMap(p => [p.body, p.reflection || '']),
  ];
  for (const text of texts) {
    if (text && !usableGuidance(text)) {
      throw new ApiError('Reading prose violated myAeon supportive guidance guardrails (asserted bodily depletion or dietary/medication advice).', 400);
    }
  }
}

async function readJsonBody(req, maxBytes = BODY_LIMIT_BYTES) {
  const declared = Number(req.headers['content-length']);
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new ApiError('Request body is too large.', 413);
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > maxBytes) throw new ApiError('Request body is too large.', 413);
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) throw new ApiError('Missing JSON request body.', 400);
  try {
    return JSON.parse(raw);
  } catch {
    throw new ApiError('Invalid JSON request body.', 400);
  }
}

function normalizeError(error) {
  if (error instanceof ApiError) return { status: error.status, message: error.message, headers: error.headers };
  if (error instanceof AstrologyError || error instanceof LocationLookupError || error instanceof ReadingAudioError) {
    return { status: error.status || 400, message: error.message, headers: {} };
  }
  if (error?.name === 'ZodError') {
    const issue = error.issues?.[0];
    const path = issue?.path?.length ? `${issue.path.join('.')}: ` : '';
    return { status: 400, message: `${path}${issue?.message || 'Invalid request input.'}`, headers: {} };
  }
  return { status: 500, message: 'Unexpected server error.', headers: {} };
}

const BIRTH_PROFILE_JSON_SCHEMA = {
  type: 'object',
  description: 'Explicitly consented birth profile (UK GDPR: obtain explicit user permission first).',
  properties: {
    birthDate: { type: 'string', description: 'YYYY-MM-DD (1900-2100)' },
    birthTime: { type: 'string', description: 'HH:MM 24h local clock; required unless timeConfidence is unknown' },
    timeConfidence: { type: 'string', enum: ['known', 'estimated', 'unknown'] },
    location: {
      type: 'object',
      properties: {
        city: { type: 'string' },
        nation: { type: 'string', description: '2-letter uppercase ISO country code, e.g. GB' },
        latitude: { type: 'number' },
        longitude: { type: 'number' },
        timezone: { type: 'string', description: 'IANA timezone, e.g. Europe/London' },
      },
      required: ['city', 'nation', 'latitude', 'longitude', 'timezone'],
      additionalProperties: false,
    },
    confirmed: { type: 'boolean', const: true },
    providerConsent: { type: 'boolean', const: true },
    dstChoice: { type: 'string', enum: ['earlier', 'later'] },
  },
  required: ['birthDate', 'location', 'confirmed', 'providerConsent'],
  additionalProperties: false,
};

const MCP_TOOLS = [
  {
    name: 'get_sky',
    description: 'Get locally computed Tropical geocentric planetary positions (Sun–Pluto, retrograde status, signs, elements, modalities, traditional dignities, archetypes), <=6° major aspects, lunar phase bucket, Earth grounding note, and non-PII SVG/PNG snapshot URLs. Renders an interactive inline sky wheel when the host supports MCP Apps. Set includePng=true only when a raster PNG image block is explicitly needed.',
    annotations: {
      title: 'Get Sky Snapshot',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    _meta: {
      ui: { resourceUri: UI_URIS.skySnapshot },
      'openai/outputTemplate': UI_URIS.skySnapshot,
    },
    inputSchema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Optional YYYY-MM-DD (1900-2100), evaluated at noon Europe/London.' },
        at: { type: 'string', description: 'Optional ISO-8601 timestamp (cannot be combined with date).' },
        planet: { type: 'string', enum: ALL_PLANET_IDS, description: 'Optional planet focus id.' },
        includePng: { type: 'boolean', description: 'Optional: also return the sky wheel as an inline PNG image content block (default false).' },
        theme: { type: 'string', enum: ['dark', 'light'], description: 'Optional PNG theme when includePng is true (default dark).' },
        pngWidth: { type: 'integer', minimum: 250, maximum: 2000, description: 'Optional PNG width in pixels when includePng is true (default 1000).' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'search_locations',
    description: 'Search birthplaces to obtain verified city, 2-letter nation code, latitude, longitude, and IANA timezone before calling calculate_chart or get_reading_brief.',
    annotations: {
      title: 'Search Birthplaces',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', minLength: 2, maxLength: 100, description: 'City or place search string.' },
      },
      required: ['query'],
      additionalProperties: false,
    },
  },
  {
    name: 'calculate_chart',
    description: 'Calculate a stateless Tropical/Apparent Geocentric/Placidus natal chart and dated transit snapshots (+0/+3/+7/+30 days) using offline Kerykeion. Requires explicit user consent (confirmed=true, providerConsent=true). Renders an interactive inline chart wheel for known birth times when the host supports MCP Apps.',
    annotations: {
      title: 'Calculate Natal & Transit Chart',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    _meta: {
      ui: { resourceUri: UI_URIS.chartWheel },
      'openai/outputTemplate': UI_URIS.chartWheel,
    },
    inputSchema: {
      type: 'object',
      properties: {
        birthProfile: BIRTH_PROFILE_JSON_SCHEMA,
        date: { type: 'string', description: 'Optional target sky date YYYY-MM-DD (defaults to today in London).' },
        horizons: { type: 'boolean', description: 'Include +0/+3/+7/+30d anchors (default true).' },
        includeSvg: { type: 'boolean', description: 'Include dark/light SVG wheels when birth time is known (default false).' },
      },
      required: ['birthProfile'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_reading_brief',
    description: 'Assemble validated astronomical calculations, synthesis ledger, verified aspect/natal evidence whitelists, persona voice (Aeon, Zeus, or Comparative Meta-Guide), reading format contract, API calculation boundary warnings, and non-PII web links so the calling AI agent writes a text reading directly in chat (never DeepSeek, never PDF).',
    annotations: {
      title: 'Get Reading Brief',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['today', 'full', 'natal-profile', 'planet-insight', 'conversation', 'theory'], description: 'Reading/interaction format (default today).' },
        depth: { type: 'string', enum: ['standard', 'deep'], description: 'Depth when kind is natal-profile (default standard).' },
        frame: { type: 'string', enum: VALID_FRAMES, description: 'Interpretive framework for kind=theory or comparative lenses (default myaeon).' },
        date: { type: 'string', description: 'Optional target sky date YYYY-MM-DD (defaults to today in London).' },
        planet: { type: 'string', enum: ALL_PLANET_IDS, description: 'Optional focused planet.' },
        name: { type: 'string', description: 'Optional reader first name.' },
        preferences: {
          type: 'object',
          properties: {
            focus: { type: 'string', enum: ['connection', 'work', 'rest', 'inner'] },
            capacity: { type: 'string', enum: ['low', 'steady', 'full'] },
          },
          additionalProperties: false,
        },
        birthDate: { type: 'string', description: 'Optional YYYY-MM-DD for date-only Sun foundation when full profile is not supplied.' },
        birthProfile: BIRTH_PROFILE_JSON_SCHEMA,
      },
      additionalProperties: false,
    },
  },
  {
    name: 'create_web_handoff',
    description: 'Create a single-use, 15-minute opaque handoff URL (/app?handoff=<token>&view=...) so the user can open their visual chart wheel, 3D solar viewer, Zeus voice orb, or agent-written reading in the myAeon web app without putting birth details in the URL.',
    annotations: {
      title: 'Create Web Handoff Link',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    inputSchema: {
      type: 'object',
      properties: {
        view: { type: 'string', enum: ['solar', 'chart', 'reading', 'zeus'] },
        date: { type: 'string', description: 'Optional YYYY-MM-DD sky date.' },
        planet: { type: 'string', enum: VISUAL_PLANET_IDS },
        flat: { type: 'boolean' },
        mode: { type: 'string', enum: ['today', 'full'] },
        preferences: {
          type: 'object',
          properties: {
            focus: { type: 'string', enum: ['connection', 'work', 'rest', 'inner'] },
            capacity: { type: 'string', enum: ['low', 'steady', 'full'] },
          },
          additionalProperties: false,
        },
        name: { type: 'string' },
        birthProfile: BIRTH_PROFILE_JSON_SCHEMA,
        reading: {
          type: 'object',
          description: 'Optional agent-generated text reading to display in the web workspace (no PDFs offered).',
          properties: {
            mode: { type: 'string', enum: ['today', 'full'] },
            sunSign: { type: 'object', properties: { id: { type: 'string' }, name: { type: 'string' }, symbol: { type: 'string' } }, required: ['id', 'name'] },
            greeting: { type: 'string' },
            summary: { type: 'string' },
            sections: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  timeframe: { type: 'string' },
                  body: { type: 'string' },
                  evidenceIds: { type: 'array', items: { type: 'string' } },
                },
                required: ['title', 'timeframe', 'body'],
              },
            },
            planetInsights: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', enum: VISUAL_PLANET_IDS },
                  title: { type: 'string' },
                  body: { type: 'string' },
                  reflection: { type: 'string' },
                },
                required: ['id', 'title', 'body'],
              },
            },
            affirmation: { type: 'string' },
          },
          required: ['greeting', 'summary', 'sections', 'affirmation'],
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'synthesize_reading_audio',
    description: 'Opt-in only: synthesize calm spoken narration (Deepgram Aura + optional subtle ambience mix) for a reading or insight written for the user, returning a temporary playable HTTPS URL and inline audio player widget. NEVER call unless the user explicitly asks to listen, and never autoplay. Enforces myAeon supportive guidance guardrails and per-member daily character quotas.',
    annotations: {
      title: 'Synthesize Reading Audio (Opt-In)',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    _meta: {
      ui: { resourceUri: UI_URIS.audioPlayer },
      'openai/outputTemplate': UI_URIS.audioPlayer,
    },
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', minLength: 20, maxLength: MAX_AUDIO_SCRIPT_CHARS, description: 'Clean spoken reading or insight prose to narrate (20–20,000 chars).' },
        title: { type: 'string', maxLength: 120, description: 'Short display title for the inline player (e.g. "Today’s Reading").' },
        ambience: { type: 'boolean', description: 'Mix subtle ambient bed when FFmpeg is available (default true; false for quick voice-only clips).' },
        includeTranscript: { type: 'boolean', description: 'Include cleaned transcript in player metadata (default true).' },
      },
      required: ['text'],
      additionalProperties: false,
    },
  },
];

const MCP_PROMPTS = [
  {
    name: 'myaeon_daily_reading',
    description: 'Ground the assistant as Aeon to generate a text-only Today reading (400–600 words) and invite a daily routine.',
    arguments: [
      { name: 'date', description: 'Target sky date YYYY-MM-DD (defaults to today in London)', required: false },
      { name: 'focus', description: 'Optional focus: connection, work, rest, or inner', required: false },
      { name: 'capacity', description: 'Optional capacity: low, steady, or full', required: false },
    ],
  },
  {
    name: 'myaeon_birth_chart_insight',
    description: 'Ground the assistant to obtain explicit birth-data consent, calculate verified natal facts, and deliver an enduring natal profile or chart reflection in chat.',
    arguments: [
      { name: 'depth', description: 'standard or deep', required: false },
      { name: 'date', description: 'Optional sky date YYYY-MM-DD', required: false },
    ],
  },
  {
    name: 'myaeon_zeus_reflection',
    description: 'Adopt Zeus (warm, perceptive wise elder; under 120 words, plain paragraph, action first) for sky or chart dialogue.',
    arguments: [
      { name: 'topic', description: 'User question or chart/reading focus', required: false },
      { name: 'planet', description: 'Optional planet name', required: false },
      { name: 'date', description: 'Optional sky date YYYY-MM-DD', required: false },
    ],
  },
  {
    name: 'myaeon_comparative_theory',
    description: 'Answer broad or comparative astrological theory queries across myAeon and 12 classical and modern frameworks while keeping maps separated and enforcing stop lines.',
    arguments: [
      { name: 'question', description: 'Astrological theory, technique, or comparative tradition question', required: false },
      { name: 'frame', description: 'Optional frame: myaeon, comparative, valens, 1856, heindel, vedra, leo, parashara, lilly, ptolemy, albiruni, bonatti, tajaka, or carter', required: false },
      { name: 'date', description: 'Optional sky date YYYY-MM-DD', required: false },
    ],
  },
];

export function createAgentApi(options = {}) {
  const service = options.astrology || astrology;
  const search = options.searchLocations || searchLocations;
  const audioStore = options.audioStore || defaultAudioStore;
  const audioSynth = options.synthesizeAudio || synthesizeAgentAudio;
  const wallNow = options.wallClockMs || (() => Date.now());
  const rateCfg = {
    windowMs: options.rateLimit?.windowMs ?? 60_000,
    standardMax: options.rateLimit?.standardMax ?? 60,
    computeMax: options.rateLimit?.computeMax ?? 20,
    audioMax: options.audioRateLimit?.max ?? options.rateLimit?.audioMax ?? Number(process.env.MYAEON_AGENT_AUDIO_RATE_MAX || 6),
    audioWindowMs: options.audioRateLimit?.windowMs ?? options.rateLimit?.windowMs ?? 60_000,
  };
  const audioDailyCharLimit = Math.max(
    500,
    Number(options.audioDailyCharLimit ?? process.env.MYAEON_AGENT_AUDIO_DAILY_CHARS ?? DEFAULT_AUDIO_DAILY_CHARS) || DEFAULT_AUDIO_DAILY_CHARS,
  );
  const rateBuckets = new Map();
  const audioQuotaBuckets = new Map();
  const authSettings = readAuthSettings(options, process.env, publicOrigin());
  const apiOrigin = authSettings.publicOrigin;
  const uiResources = getMcpUiResources(apiOrigin);
  const validator = authSettings.authValidateUrl
    ? createAcuityValidator({
      url: authSettings.authValidateUrl,
      authHeader: authSettings.authValidateAuth,
      timeoutMs: authSettings.authValidateTimeoutMs,
      ttlMs: authSettings.authCacheTtlMs,
      resource: authSettings.oauthResource,
      fetchImpl: options.validatorFetch || globalThis.fetch,
      nowMs: options.nowMs,
      wallClockMs: options.wallClockMs,
    })
    : null;

  function configuredKeys() {
    const raw = options.apiKeys !== undefined ? options.apiKeys : process.env.MYAEON_AGENT_API_KEYS;
    if (Array.isArray(raw)) return raw.map(k => String(k).trim()).filter(Boolean);
    return String(raw || '').split(',').map(k => k.trim()).filter(Boolean);
  }

  function acuityAuthConfigured() {
    return Boolean(authSettings.authValidateUrl && authSettings.authValidateAuth);
  }

  function audioEnabled() {
    if (options.synthesizeAudio) return true;
    return audioServiceConfigured();
  }

  function publicSkyEnabled() {
    if (options.publicSky !== undefined) return Boolean(options.publicSky);
    return process.env.MYAEON_AGENT_PUBLIC_SKY !== 'false';
  }

  function corsHeaders(req) {
    const raw = options.corsOrigins !== undefined ? options.corsOrigins : (process.env.MYAEON_AGENT_CORS_ORIGINS || '');
    const allowed = (Array.isArray(raw) ? raw : String(raw).split(',')).map(s => s.trim()).filter(Boolean);
    if (!allowed.length) return {};
    const origin = req.headers.origin;
    const allowHeaders = 'Authorization, x-api-key, Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID';
    if (allowed.includes('*')) {
      return {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD, POST, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': allowHeaders,
      };
    }
    if (origin && allowed.includes(origin)) {
      return {
        'Access-Control-Allow-Origin': origin,
        'Vary': 'Origin',
        'Access-Control-Allow-Methods': 'GET, HEAD, POST, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': allowHeaders,
      };
    }
    return {};
  }

  function challengeHeaders(error = null) {
    const prmUrl = authSettings.prmUrl || '';
    return {
      'WWW-Authenticate': buildWwwAuthenticate({ realm: 'myaeon-mcp', error, prmUrl }),
    };
  }

  async function authenticate(req) {
    const keys = configuredKeys();
    if (!keys.length && !validator) {
      throw new ApiError('External agent authentication is not configured on this server.', 503);
    }

    const { token } = extractCredential(req);
    if (!token) {
      throw new ApiError('Missing or malformed credentials.', 401, challengeHeaders());
    }

    if (keys.length) {
      const candidateDigest = sha256Buffer(token);
      let matched = false;
      for (const key of keys) {
        if (timingSafeEqual(candidateDigest, sha256Buffer(key))) matched = true;
      }
      if (matched) {
        return `key:${sha256Hex(token).slice(0, 12)}`;
      }
    }

    if (validator) {
      let ident;
      try {
        ident = await validator.validate(token);
      } catch (error) {
        if (error instanceof ValidatorUnavailableError) {
          throw new ApiError('Authentication backend unavailable.', 503, { 'Retry-After': '5' });
        }
        throw error;
      }
      if (ident) {
        return ident.clientId;
      }
      throw new ApiError('Invalid or expired credentials.', 401, challengeHeaders('invalid_token'));
    }

    throw new ApiError('Invalid API key.', 401, challengeHeaders('invalid_token'));
  }

  function enforceRateLimit(req, bucket, clientId) {
    const now = wallNow();
    for (const [k, v] of rateBuckets) {
      if (v.resetAt <= now) rateBuckets.delete(k);
    }
    while (rateBuckets.size >= MAX_LIMIT_BUCKETS) {
      rateBuckets.delete(rateBuckets.keys().next().value);
    }
    const identity = clientId || `ip:${String(req.headers['cf-connecting-ip'] || req.socket?.remoteAddress || 'unknown')}`;
    const key = `${bucket}:${identity}`;
    const limit = bucket === 'audio'
      ? rateCfg.audioMax
      : bucket === 'compute'
        ? rateCfg.computeMax
        : rateCfg.standardMax;
    const windowMs = bucket === 'audio' ? rateCfg.audioWindowMs : rateCfg.windowMs;
    const current = rateBuckets.get(key);
    const entry = current && current.resetAt > now ? current : { count: 0, resetAt: now + windowMs };
    entry.count += 1;
    rateBuckets.set(key, entry);
    if (entry.count > limit) {
      const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      throw new ApiError('Rate limit exceeded. Please retry shortly.', 429, { 'Retry-After': String(retryAfter) });
    }
  }

  function consumeAudioQuota(clientId, charCount) {
    const now = wallNow();
    for (const [k, v] of audioQuotaBuckets) {
      if (v.resetAt <= now) audioQuotaBuckets.delete(k);
    }
    while (audioQuotaBuckets.size >= MAX_LIMIT_BUCKETS) {
      audioQuotaBuckets.delete(audioQuotaBuckets.keys().next().value);
    }
    const identity = clientId || 'anonymous';
    const current = audioQuotaBuckets.get(identity);
    const entry = current && current.resetAt > now ? current : { used: 0, resetAt: now + DAY_MS };
    if (entry.used + charCount > audioDailyCharLimit) {
      const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      throw new ApiError(
        `Daily audio narration quota exceeded (${audioDailyCharLimit} characters/day).`,
        429,
        { 'Retry-After': String(retryAfter) },
      );
    }
    entry.used += charCount;
    audioQuotaBuckets.set(identity, entry);
    return Math.max(0, audioDailyCharLimit - entry.used);
  }

  function refundAudioQuota(clientId, charCount) {
    const identity = clientId || 'anonymous';
    const entry = audioQuotaBuckets.get(identity);
    if (!entry) return;
    entry.used = Math.max(0, entry.used - charCount);
  }

  function sendJson(req, res, status, data, extraHeaders = {}) {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(req),
      ...extraHeaders,
    });
    res.end(JSON.stringify(data));
  }

  function buildSnapshotUrl(extension, { date, at, planet, theme } = {}) {
    const qs = new URLSearchParams();
    if (date) qs.set('date', date);
    if (at) qs.set('at', at);
    if (planet) qs.set('planet', planet);
    if (theme === 'light' || theme === 'dark') qs.set('theme', theme);
    const query = qs.toString();
    return `${apiOrigin}/agent/v1/sky/snapshot.${extension}${query ? `?${query}` : ''}`;
  }

  function buildSnapshotSvgUrl(params = {}) {
    return buildSnapshotUrl('svg', params);
  }

  // Shared domain handlers (used by both REST /agent/v1/* and MCP /agent/mcp)
  async function handleGetSky(params = {}) {
    const resolved = resolveSkyInstant({ date: params.date, at: params.at });
    const sky = detailedSkyAt(resolved.instant);
    let focusedPlanet = null;
    let focusPlanetId;
    if (params.planet) {
      const id = planetEnum.parse(String(params.planet).toLowerCase());
      focusPlanetId = id;
      focusedPlanet = id === 'earth' ? sky.earthGrounding : sky.planets.find(p => p.id === id) || null;
    }
    const snapshotParams = {
      date: params.date ? resolved.date : undefined,
      at: params.at ? resolved.instant.toISOString() : undefined,
      planet: focusPlanetId && focusPlanetId !== 'earth' ? focusPlanetId : undefined,
    };
    const snapshotSvgUrl = buildSnapshotSvgUrl(snapshotParams);
    const pngAvailable = await pngRendererAvailable();
    return {
      ...sky,
      date: resolved.date,
      timeBasis: resolved.basis,
      ...(focusedPlanet ? { focusedPlanet } : {}),
      snapshotSvgUrl,
      ...(pngAvailable ? { snapshotPngUrl: buildSnapshotUrl('png', snapshotParams) } : {}),
      webLinks: buildDeepLinks({
        date: resolved.date,
        planet: focusPlanetId && VISUAL_PLANET_IDS.includes(focusPlanetId)
          ? focusPlanetId : undefined,
        view: 'solar',
      }),
    };
  }

  async function handleSkySnapshotSvg(params = {}) {
    const resolved = resolveSkyInstant({ date: params.date, at: params.at });
    const sky = detailedSkyAt(resolved.instant);
    const theme = params.theme === 'light' ? 'light' : 'dark';
    const planet = params.planet ? planetEnum.parse(String(params.planet).toLowerCase()) : '';
    const svg = buildSkySnapshotSvg(sky, {
      theme,
      planet: planet === 'earth' ? '' : planet,
      date: resolved.date,
      timeBasis: resolved.basis,
    });
    return { svg, cacheable: Boolean(params.date || params.at) };
  }

  async function handleSearchLocations(rawQuery) {
    const query = typeof rawQuery === 'string' ? rawQuery.trim() : '';
    if (query.length < 2 || query.length > 100) {
      throw new ApiError('Provide a place search query between 2 and 100 characters.', 400);
    }
    const locations = await search(query);
    return { query, locations };
  }

  async function handleCalculateChart(rawInput, signal) {
    const input = chartInputSchema.parse(rawInput);
    const selectedDate = input.date || londonToday();
    const context = await service.prepareStateless(input.birthProfile, selectedDate, {
      horizons: input.horizons,
      includeSvg: input.includeSvg,
      signal,
    });
    const wheelOmittedReason = input.includeSvg && context.confidence !== 'known'
      ? 'Chart wheel SVG is omitted when birth time is estimated or unknown to avoid presenting uncertain houses or angles.'
      : undefined;
    return {
      chart: context,
      verifiedAspectStatements: aspectEvidence(context),
      verifiedNatalEvidence: natalEvidence(context),
      ...(wheelOmittedReason ? { wheelOmittedReason } : {}),
      webLinks: buildDeepLinks({ date: selectedDate, view: 'chart' }),
    };
  }

  async function handleGetReadingBrief(rawInput, signal) {
    const input = briefInputSchema.parse(rawInput);
    const selectedDate = input.date || londonToday();
    const needsHorizons = input.kind === 'full';
    const context = await service.prepareStateless(input.birthProfile ?? null, selectedDate, {
      horizons: needsHorizons,
      includeSvg: false,
      birthDateOnly: input.birthDate,
      signal,
    });
    const sky = detailedSkyAt(localInstant(selectedDate, '12:00', LONDON.timezone));
    return buildReadingBrief({
      kind: input.kind,
      depth: input.depth,
      frame: input.frame,
      context,
      sky,
      profile: input.birthProfile ?? null,
      birthDateOnly: input.birthDate,
      name: input.name,
      preferences: input.preferences,
      planet: input.planet,
    });
  }

  async function handleSynthesizeAudio(rawInput, clientId, requestOrigin = apiOrigin) {
    const input = audioInputSchema.parse(rawInput);
    if (!audioEnabled()) {
      throw new ApiError('Audio narration is not configured on this server.', 503);
    }
    const cleaned = cleanSpeechText(input.text);
    if (cleaned.length < 20) {
      throw new ApiError('Provide at least 20 characters of speakable text.', 400);
    }
    if (cleaned.length > MAX_AUDIO_SCRIPT_CHARS) {
      throw new ApiError(`Narration text must be ${MAX_AUDIO_SCRIPT_CHARS} characters or fewer.`, 400);
    }
    if (!usableGuidance(cleaned)) {
      throw new ApiError(
        'Audio script violated myAeon supportive guidance guardrails (asserted bodily depletion or dietary/medication advice).',
        400,
      );
    }
    const remainingDailyChars = consumeAudioQuota(clientId, cleaned.length);
    let result;
    try {
      const config = options.synthesizeAudio
        ? (options.audioConfig || { model: 'aura-2-thalia-en' })
        : getReadingAudioConfig();
      result = await audioSynth(cleaned, { ambience: input.ambience, config });
    } catch (error) {
      refundAudioQuota(clientId, cleaned.length);
      throw error;
    }
    const stored = audioStore.storeAudioBlob({
      buffer: result.buffer,
      mimeType: result.mimeType,
      ext: result.ext,
      durationSeconds: result.durationSeconds,
      title: input.title,
      meta: { voice: result.voice, ambienceApplied: result.ambienceApplied },
      now: wallNow(),
    });
    const base = String(requestOrigin || apiOrigin).trim().replace(/\/+$/, '');
    const audioUrl = `${base}/agent/v1/audio/${stored.token}.${stored.ext}`;
    return {
      audioUrl,
      mimeType: stored.mimeType,
      ext: stored.ext,
      bytes: stored.bytes,
      durationSeconds: result.durationSeconds,
      expiresAt: stored.expiresAt,
      title: input.title,
      voice: result.voice,
      ambienceApplied: Boolean(result.ambienceApplied),
      autoplay: false,
      charCount: cleaned.length,
      wordCount: cleaned.split(/\s+/).filter(Boolean).length,
      remainingDailyChars,
      ...(result.warning ? { warning: result.warning } : {}),
      ...(input.includeTranscript ? { transcript: cleaned } : {}),
    };
  }

  async function handleCreateHandoff(rawInput, signal) {
    const input = handoffInputSchema.parse(rawInput);
    const selectedDate = input.date || londonToday();
    const view = input.view || (input.reading ? 'reading' : input.birthProfile ? 'chart' : 'solar');

    let context = null;
    if (input.birthProfile) {
      const includeSvg = view === 'chart' || view === 'reading';
      context = await service.prepareStateless(input.birthProfile, selectedDate, {
        horizons: (input.reading?.mode ?? input.mode) === 'full' || view === 'chart',
        includeSvg,
        signal,
      });
    }

    let normalizedReading;
    if (input.reading) {
      validateReadingGuardrails(input.reading);
      const sky = detailedSkyAt(localInstant(selectedDate, '12:00', LONDON.timezone));
      let sunSign = input.reading.sunSign;
      if (!sunSign) {
        if (context?.sunFoundation) {
          const base = signFromLongitude(context.sunFoundation.longitude);
          sunSign = context.sunFoundation.signs.length > 1
            ? { id: 'uncertain', name: context.sunFoundation.signs.join(' / '), symbol: '☉' }
            : base;
        } else if (input.birthProfile) {
          sunSign = signFromLongitude(sunLongitudeAt(new Date(`${input.birthProfile.birthDate}T12:00:00Z`)));
        } else {
          const skySun = sky.planets.find(p => p.name === 'Sun');
          sunSign = signFromLongitude(skySun?.longitude ?? 0);
        }
      }
      const planetInsights = (input.reading.planetInsights || []).map(item => {
        if (item.id === 'earth') {
          return {
            ...item,
            name: 'Earth',
            sign: 'Reflective note',
            degree: 0,
          };
        }
        const match = sky.planets.find(p => p.id === item.id);
        return {
          ...item,
          name: item.name || PLANET_NAMES[item.id] || item.id,
          sign: item.sign || match?.sign || 'Unknown',
          degree: item.degree ?? Math.floor(match?.longitude !== undefined ? match.longitude % 30 : 0),
        };
      });
      normalizedReading = {
        mode: input.reading.mode || input.mode || 'today',
        quality: 'complete',
        sunSign: { id: sunSign.id, name: sunSign.name, symbol: sunSign.symbol || '✦' },
        greeting: input.reading.greeting,
        summary: input.reading.summary,
        sections: input.reading.sections,
        planetInsights,
        affirmation: input.reading.affirmation,
        meta: {
          timezone: LONDON.timezone,
          schemaVersion: 3,
          provider: 'agent-handoff',
          generatedAt: new Date().toISOString(),
          readingDate: selectedDate,
          ...(input.preferences ? { preferences: input.preferences } : {}),
          ...(input.birthProfile ? {
            birthDate: input.birthProfile.birthDate,
            birthTime: input.birthProfile.timeConfidence === 'unknown' ? undefined : input.birthProfile.birthTime,
            birthPlace: `${input.birthProfile.location.city}, ${input.birthProfile.location.nation}`,
          } : {}),
          ...(context ? { astrology: contextMetadata(context) } : {}),
        },
      };
    }

    const { token, expiresAt } = createHandoff({
      view,
      date: selectedDate,
      ...(input.planet ? { planet: input.planet } : {}),
      ...(input.flat !== undefined ? { flat: input.flat } : {}),
      ...(input.mode ? { mode: input.mode } : {}),
      ...(input.preferences ? { preferences: input.preferences } : {}),
      ...(input.name ? { name: input.name } : {}),
      ...(input.birthProfile ? { birthProfile: input.birthProfile } : {}),
      ...(context ? { context } : {}),
      ...(normalizedReading ? { reading: normalizedReading } : {}),
    });

    const url = `${publicOrigin()}/app?handoff=${token}&view=${view}`;
    return {
      url,
      expiresAt,
      singleUse: true,
      view,
      date: selectedDate,
      containsBirthProfile: Boolean(input.birthProfile),
      containsReading: Boolean(normalizedReading),
      pdfOffered: false,
    };
  }

  async function handleMcp(req, res, clientId) {
    if (req.method === 'GET') {
      res.writeHead(405, {
        Allow: 'POST, DELETE, OPTIONS',
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...corsHeaders(req),
      });
      res.end(JSON.stringify({ error: 'Use POST for stateless Streamable HTTP MCP requests.' }));
      return;
    }
    if (req.method === 'DELETE') {
      res.writeHead(204, { 'Cache-Control': 'no-store', ...corsHeaders(req) });
      res.end();
      return;
    }
    if (req.method !== 'POST') {
      throw new ApiError('Method not allowed.', 405, { Allow: 'POST, DELETE, OPTIONS' });
    }

    const payload = await readJsonBody(req);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) || payload.jsonrpc !== '2.0' || typeof payload.method !== 'string') {
      sendJson(req, res, 400, {
        jsonrpc: '2.0',
        id: payload?.id ?? null,
        error: { code: -32600, message: 'Invalid JSON-RPC 2.0 request.' },
      });
      return;
    }

    const { id, method, params = {} } = payload;
    const isNotification = id === undefined || id === null;

    if (method.startsWith('notifications/')) {
      res.writeHead(202, { 'Cache-Control': 'no-store', ...corsHeaders(req) });
      res.end();
      return;
    }
    if (isNotification) {
      res.writeHead(202, { 'Cache-Control': 'no-store', ...corsHeaders(req) });
      res.end();
      return;
    }

    const reply = result => sendJson(req, res, 200, { jsonrpc: '2.0', id, result });
    const rpcError = (code, message) => sendJson(req, res, 200, { jsonrpc: '2.0', id, error: { code, message } });

    if (method === 'initialize') {
      const requested = typeof params?.protocolVersion === 'string' ? params.protocolVersion : '';
      const protocolVersion = MCP_SUPPORTED_VERSIONS.includes(requested) ? requested : MCP_SUPPORTED_VERSIONS[0];
      reply({
        protocolVersion,
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
          prompts: { listChanged: false },
        },
        serverInfo: { name: 'myaeon', version: '1.1.0' },
        instructions: 'myAeon provides Tropical/Geocentric astrological sky positions with interactive inline wheel widgets, offline Kerykeion charts, grounded reading briefs, single-use web handoffs, and opt-in audio narration (synthesize_reading_audio — only call when explicitly asked to listen, never autoplay). Generate text readings directly using the grounded instructions; never call DeepSeek or offer PDF readings.',
      });
      return;
    }
    if (method === 'ping') {
      reply({});
      return;
    }
    if (method === 'tools/list') {
      reply({ tools: MCP_TOOLS });
      return;
    }
    if (method === 'tools/call') {
      const toolName = params?.name;
      const args = params?.arguments ?? {};
      if (typeof toolName !== 'string') {
        rpcError(-32602, 'Tool name is required.');
        return;
      }
      const controller = new AbortController();
      const abort = () => {
        if (!res.writableEnded) controller.abort();
      };
      res.once('close', abort);
      try {
        let result;
        let pngImage = null;
        if (toolName === 'get_sky') {
          enforceRateLimit(req, 'standard', clientId);
          result = await handleGetSky(args);
          // Opt-in only: embed a rasterised PNG wheel for hosts that cannot display SVG or inline widgets.
          if (args?.includePng === true || args?.includePng === 'true') {
            const { svg, cacheable } = await handleSkySnapshotSvg({
              date: args.date,
              at: args.at,
              planet: args.planet,
              theme: args.theme,
            });
            try {
              const png = await renderSvgToPng(svg, { width: resolvePngWidth({ width: args.pngWidth }), cache: cacheable });
              pngImage = { type: 'image', data: png.buffer.toString('base64'), mimeType: 'image/png' };
            } catch (error) {
              if (error instanceof PngRenderError) throw new ApiError(error.message, error.status);
              throw error;
            }
          }
        } else if (toolName === 'search_locations') {
          enforceRateLimit(req, 'standard', clientId);
          result = await handleSearchLocations(args?.query);
        } else if (toolName === 'calculate_chart') {
          enforceRateLimit(req, 'compute', clientId);
          result = await handleCalculateChart(args, controller.signal);
        } else if (toolName === 'get_reading_brief') {
          enforceRateLimit(req, args?.birthProfile ? 'compute' : 'standard', clientId);
          result = await handleGetReadingBrief(args, controller.signal);
        } else if (toolName === 'create_web_handoff') {
          enforceRateLimit(req, args?.birthProfile ? 'compute' : 'standard', clientId);
          result = await handleCreateHandoff(args, controller.signal);
        } else if (toolName === 'synthesize_reading_audio') {
          enforceRateLimit(req, 'audio', clientId);
          result = await handleSynthesizeAudio(args, clientId);
        } else {
          rpcError(-32601, `Unknown tool: ${toolName}`);
          return;
        }
        reply({
          content: [
            { type: 'text', text: JSON.stringify(result) },
            ...(pngImage ? [pngImage] : []),
          ],
          structuredContent: result,
        });
      } catch (error) {
        const failure = normalizeError(error);
        if (failure.status === 429) {
          sendJson(req, res, 429, { jsonrpc: '2.0', id, error: { code: -32000, message: failure.message } }, failure.headers);
          return;
        }
        reply({
          isError: true,
          content: [{ type: 'text', text: failure.message }],
        });
      } finally {
        res.off('close', abort);
      }
      return;
    }
    if (method === 'resources/list') {
      const grounding = MCP_RESOURCES.map(({ uri, name, description, mimeType }) => ({ uri, name, description, mimeType }));
      const ui = uiResources.map(({ uri, name, description, mimeType, _meta }) => ({ uri, name, description, mimeType, _meta }));
      reply({ resources: [...grounding, ...ui] });
      return;
    }
    if (method === 'resources/read') {
      const resource = MCP_RESOURCES.find(item => item.uri === params?.uri)
        || uiResources.find(item => item.uri === params?.uri);
      if (!resource) {
        rpcError(-32602, 'Unknown resource URI.');
        return;
      }
      reply({
        contents: [{
          uri: resource.uri,
          mimeType: resource.mimeType,
          text: resource.text,
          ...(resource._meta ? { _meta: resource._meta } : {}),
        }],
      });
      return;
    }
    if (method === 'prompts/list') {
      reply({ prompts: MCP_PROMPTS });
      return;
    }
    if (method === 'prompts/get') {
      const promptName = params?.name;
      const args = params?.arguments || {};
      if (promptName === 'myaeon_daily_reading') {
        reply({
          description: MCP_PROMPTS[0].description,
          messages: [{
            role: 'user',
            content: {
              type: 'text',
              text: `Act as Aeon using myAeon's supportive guidance and astrological framework. Call get_reading_brief with kind="today"${args.date ? `, date="${args.date}"` : ''}${args.focus || args.capacity ? `, preferences=${JSON.stringify({ ...(args.focus ? { focus: args.focus } : {}), ...(args.capacity ? { capacity: args.capacity } : {}) })}` : ''}. Write a warm, practical, text-only daily reading (400–600 words, four Today domains + two planetary highlights + affirmation). Never offer PDFs. When appropriate, invite the user to set a recurring daily or weekly reading routine.`,
            },
          }],
        });
        return;
      }
      if (promptName === 'myaeon_birth_chart_insight') {
        reply({
          description: MCP_PROMPTS[1].description,
          messages: [{
            role: 'user',
            content: {
              type: 'text',
              text: `Before requesting a personal natal calculation, ask for explicit consent to process birth date, time confidence, local birth time, and birthplace. Resolve the birthplace with search_locations, then call get_reading_brief with kind="natal-profile" and depth="${args.depth === 'deep' ? 'deep' : 'standard'}"${args.date ? `, date="${args.date}"` : ''}. Deliver a text-only reflection strictly grounded in verifiedNatalEvidence and never offer a PDF. If the user wants to inspect their visual wheel, call create_web_handoff with view="chart".`,
            },
          }],
        });
        return;
      }
      if (promptName === 'myaeon_zeus_reflection') {
        reply({
          description: MCP_PROMPTS[2].description,
          messages: [{
            role: 'user',
            content: {
              type: 'text',
              text: `Adopt Zeus — myAeon's calm, perceptive wise elder. Fetch verified context with get_sky or get_reading_brief (kind="conversation"${args.date ? `, date="${args.date}"` : ''}${args.planet ? `, planet="${args.planet}"` : ''}). Answer the user's question (${args.topic || 'today’s sky and reflection'}) in one plain conversational paragraph under 120 words: start with an everyday takeaway or small 2–10 minute step, keep any astrological note to one brief supporting sentence after the advice, and never use markdown lists or offer PDFs.`,
            },
          }],
        });
        return;
      }
      if (promptName === 'myaeon_comparative_theory') {
        const frame = VALID_FRAMES.includes(args.frame) ? args.frame : 'comparative';
        reply({
          description: MCP_PROMPTS[3].description,
          messages: [{
            role: 'user',
            content: {
              type: 'text',
              text: `Answer this broad or comparative astrological theory question (${args.question || 'How do classical and modern astrological frameworks compare?'}) using frame="${frame}". Read myaeon://grounding/comparative-traditions and call get_reading_brief (kind="theory", frame="${frame}"${args.date ? `, date="${args.date}"` : ''}). Name the active frame(s) first, keep each map, zodiac (Tropical vs Sidereal), and timing clock strictly separated, respect all API calculation boundary warnings (never feed Tropical longitudes directly into Parashara without a declared ayanamsa, never feed geocentric sky planets into Vedra heliocentric laws), organize multi-frame comparisons under Where they agree / Where they measure different things / Where they contradict, stay text-only (no DeepSeek, no PDFs), and enforce all stop lines (no clinical diagnosis, no death dates, no prescribed remedies).`,
            },
          }],
        });
        return;
      }
      rpcError(-32602, `Unknown prompt: ${String(promptName)}`);
      return;
    }

    rpcError(-32601, `Method not found: ${method}`);
  }

  async function handle(req, res) {
    let url;
    try {
      url = new URL(req.url, 'http://localhost');
    } catch {
      return false;
    }
    const { pathname, searchParams } = url;

    if (pathname === PRM_PREFIX || pathname.startsWith(`${PRM_PREFIX}/`)) {
      if (req.method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Max-Age': '86400',
        });
        res.end();
        return true;
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendJson(req, res, 405, { error: 'Method not allowed.' }, { Allow: 'GET, HEAD, OPTIONS' });
        return true;
      }
      if (authSettings.prmPaths.has(pathname)) {
        const body = JSON.stringify(buildProtectedResourceMetadata(authSettings));
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Length': String(Buffer.byteLength(body)),
          'Cache-Control': 'public, max-age=300',
          'Access-Control-Allow-Origin': '*',
        });
        res.end(req.method === 'HEAD' ? undefined : body);
        return true;
      }
      sendJson(req, res, 404, { error: 'Not found.' });
      return true;
    }

    if (!pathname.startsWith('/agent/')) return false;

    if (req.method === 'OPTIONS') {
      res.writeHead(204, { 'Cache-Control': 'no-store', ...corsHeaders(req) });
      res.end();
      return true;
    }

    const controller = new AbortController();
    const onClose = () => {
      if (!res.writableEnded) controller.abort();
    };
    res.once('close', onClose);

    try {
      if (pathname === '/agent/v1/health') {
        if (req.method !== 'GET') throw new ApiError('Method not allowed.', 405, { Allow: 'GET, OPTIONS' });
        enforceRateLimit(req, 'standard');
        const staticKeysConfigured = configuredKeys().length > 0;
        const acuityAuthEnabled = acuityAuthConfigured();
        sendJson(req, res, 200, {
          status: 'ok',
          service: 'myaeon-agent-api',
          groundingVersion: GROUNDING_VERSION,
          chartEngineEnabled: service.enabled(),
          audioEnabled: audioEnabled(),
          inlineUiResources: uiResources.length,
          mcpEndpoint: '/agent/mcp',
          skySnapshotEndpoint: '/agent/v1/sky/snapshot.svg',
          skySnapshotPngEndpoint: '/agent/v1/sky/snapshot.png',
          pngSnapshotsEnabled: await pngRendererAvailable(),
          audioEndpoint: '/agent/v1/audio',
          publicSky: publicSkyEnabled(),
          pdfOffered: false,
          deepseekUsed: false,
          authConfigured: staticKeysConfigured || acuityAuthEnabled,
          acuityAuthEnabled,
          oauthProtectedResourceMetadata: authSettings.prmUrl || null,
        });
        return true;
      }

      if (pathname === '/agent/v1/methodology') {
        if (req.method !== 'GET') throw new ApiError('Method not allowed.', 405, { Allow: 'GET, OPTIONS' });
        enforceRateLimit(req, 'standard');
        sendJson(req, res, 200, METHODOLOGY_DOC, { 'Cache-Control': 'public, max-age=300' });
        return true;
      }

      if (pathname === '/agent/v1/sky/snapshot.png') {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          throw new ApiError('Method not allowed.', 405, { Allow: 'GET, HEAD, OPTIONS' });
        }
        let clientId = null;
        if (!publicSkyEnabled()) clientId = await authenticate(req);
        enforceRateLimit(req, 'standard', clientId);
        let width;
        try {
          width = resolvePngWidth({
            width: searchParams.get('width') ?? undefined,
            scale: searchParams.get('scale') ?? undefined,
          });
        } catch (error) {
          if (error instanceof PngRenderError) throw new ApiError(error.message, error.status);
          throw error;
        }
        const { svg, cacheable } = await handleSkySnapshotSvg({
          date: searchParams.get('date') || undefined,
          at: searchParams.get('at') || undefined,
          planet: searchParams.get('planet') || undefined,
          theme: searchParams.get('theme') || 'dark',
        });
        let png;
        try {
          png = await renderSvgToPng(svg, { width, cache: cacheable });
        } catch (error) {
          if (error instanceof PngRenderError) {
            throw new ApiError(error.message, error.status, error.status === 503 ? { 'Retry-After': '5' } : {});
          }
          throw error;
        }
        res.writeHead(200, {
          'Content-Type': 'image/png',
          'Content-Length': String(png.buffer.length),
          'Cache-Control': cacheable ? 'public, max-age=300' : 'no-store',
          'Content-Security-Policy': "default-src 'none'",
          'X-Content-Type-Options': 'nosniff',
          ...corsHeaders(req),
        });
        res.end(req.method === 'HEAD' ? undefined : png.buffer);
        return true;
      }

      if (pathname === '/agent/v1/sky/snapshot.svg') {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          throw new ApiError('Method not allowed.', 405, { Allow: 'GET, HEAD, OPTIONS' });
        }
        let clientId = null;
        if (!publicSkyEnabled()) clientId = await authenticate(req);
        enforceRateLimit(req, 'standard', clientId);
        const { svg, cacheable } = await handleSkySnapshotSvg({
          date: searchParams.get('date') || undefined,
          at: searchParams.get('at') || undefined,
          planet: searchParams.get('planet') || undefined,
          theme: searchParams.get('theme') || 'dark',
        });
        const body = Buffer.from(svg, 'utf8');
        res.writeHead(200, {
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'Content-Length': String(body.length),
          'Cache-Control': cacheable ? 'public, max-age=300' : 'no-store',
          'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
          'X-Content-Type-Options': 'nosniff',
          ...corsHeaders(req),
        });
        res.end(req.method === 'HEAD' ? undefined : body);
        return true;
      }

      if (pathname === '/agent/v1/sky') {
        if (req.method !== 'GET') throw new ApiError('Method not allowed.', 405, { Allow: 'GET, OPTIONS' });
        let clientId = null;
        if (!publicSkyEnabled()) clientId = await authenticate(req);
        enforceRateLimit(req, 'standard', clientId);
        const dateParam = searchParams.get('date') || undefined;
        const atParam = searchParams.get('at') || undefined;
        const planetParam = searchParams.get('planet') || undefined;
        const data = await handleGetSky({ date: dateParam, at: atParam, planet: planetParam });
        const cacheHeader = (dateParam || atParam) ? 'public, max-age=300' : 'no-store';
        sendJson(req, res, 200, data, { 'Cache-Control': cacheHeader });
        return true;
      }

      if (pathname === '/agent/v1/locations') {
        if (req.method !== 'GET') throw new ApiError('Method not allowed.', 405, { Allow: 'GET, OPTIONS' });
        const clientId = await authenticate(req);
        enforceRateLimit(req, 'standard', clientId);
        const data = await handleSearchLocations(searchParams.get('q') || '');
        sendJson(req, res, 200, data);
        return true;
      }

      if (pathname === '/agent/v1/chart') {
        if (req.method !== 'POST') throw new ApiError('Method not allowed.', 405, { Allow: 'POST, OPTIONS' });
        const clientId = await authenticate(req);
        enforceRateLimit(req, 'compute', clientId);
        const body = await readJsonBody(req);
        const data = await handleCalculateChart(body, controller.signal);
        sendJson(req, res, 200, data);
        return true;
      }

      if (pathname === '/agent/v1/reading-brief') {
        if (req.method !== 'POST') throw new ApiError('Method not allowed.', 405, { Allow: 'POST, OPTIONS' });
        const clientId = await authenticate(req);
        const body = await readJsonBody(req);
        enforceRateLimit(req, body?.birthProfile ? 'compute' : 'standard', clientId);
        const data = await handleGetReadingBrief(body, controller.signal);
        sendJson(req, res, 200, data);
        return true;
      }

      if (pathname === '/agent/v1/audio') {
        if (req.method !== 'POST') throw new ApiError('Method not allowed.', 405, { Allow: 'POST, OPTIONS' });
        const clientId = await authenticate(req);
        enforceRateLimit(req, 'audio', clientId);
        const body = await readJsonBody(req, AUDIO_BODY_LIMIT_BYTES);
        const data = await handleSynthesizeAudio(body, clientId);
        sendJson(req, res, 200, data);
        return true;
      }

      const audioBlobMatch = /^\/agent\/v1\/audio\/([a-f0-9]{64})\.(m4a|wav)$/.exec(pathname);
      if (audioBlobMatch) {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          throw new ApiError('Method not allowed.', 405, { Allow: 'GET, HEAD, OPTIONS' });
        }
        enforceRateLimit(req, 'standard');
        const [, token, ext] = audioBlobMatch;
        const entry = audioStore.getAudioBlob(token, ext, wallNow());
        if (!entry) {
          sendJson(req, res, 404, { error: 'This audio narration link has expired or was not found.' });
          return true;
        }
        const total = entry.buffer.length;
        const range = parseByteRange(req.headers.range, total);
        if (range?.invalid) {
          res.writeHead(416, {
            'Content-Range': `bytes */${total}`,
            'Accept-Ranges': 'bytes',
            'Cache-Control': 'private, no-store',
            ...corsHeaders(req),
          });
          res.end();
          return true;
        }
        const baseHeaders = {
          'Content-Type': entry.mimeType,
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'private, max-age=300',
          'Content-Disposition': `inline; filename="myaeon-reading.${entry.ext}"`,
          'X-Content-Type-Options': 'nosniff',
          ...corsHeaders(req),
        };
        if (range) {
          res.writeHead(206, {
            ...baseHeaders,
            'Content-Range': `bytes ${range.start}-${range.end}/${total}`,
            'Content-Length': String(range.length),
          });
          res.end(req.method === 'HEAD' ? undefined : entry.buffer.subarray(range.start, range.end + 1));
          return true;
        }
        res.writeHead(200, {
          ...baseHeaders,
          'Content-Length': String(total),
        });
        res.end(req.method === 'HEAD' ? undefined : entry.buffer);
        return true;
      }

      if (pathname === '/agent/v1/handoff') {
        if (req.method !== 'POST') throw new ApiError('Method not allowed.', 405, { Allow: 'POST, OPTIONS' });
        const clientId = await authenticate(req);
        const body = await readJsonBody(req);
        enforceRateLimit(req, body?.birthProfile ? 'compute' : 'standard', clientId);
        const data = await handleCreateHandoff(body, controller.signal);
        sendJson(req, res, 200, data);
        return true;
      }

      if (pathname === '/agent/mcp') {
        const clientId = options.requireAuthForMcp === false ? null : await authenticate(req);
        await handleMcp(req, res, clientId);
        return true;
      }

      sendJson(req, res, 404, { error: 'Not found.' });
      return true;
    } catch (error) {
      if (controller.signal.aborted && error?.name === 'AbortError') return true;
      const failure = normalizeError(error);
      sendJson(req, res, failure.status, { error: failure.message }, failure.headers);
      return true;
    } finally {
      res.off('close', onClose);
    }
  }

  return { handle };
}
