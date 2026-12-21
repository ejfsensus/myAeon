# myAeon External API, MCP, Web Handoff & Daily Routine Guide

Use only the host’s trusted myAeon connection. These are the version 3 interfaces where deployed. Check tool availability and input schemas. For REST, first request `https://myaeon.acuity.institute/agent/v1/health` or the configured trusted deployment’s equivalent. Check for a valid JSON response, chart availability, audio availability and public sky access before requesting personal data. Never use browser `/api/*` routes.

On a missing tool, use the corresponding authorised REST operation if available. For 401/403, direct the user to connection settings. For a 404, HTML page, disabled engine, throttling or an invalid response, explain the missing capability and give a useful alternative. A working public sky allows a general check-in even without a personal brief. Otherwise offer [myAeon](https://myaeon.acuity.institute/app) or explain a supplied placement. Do not retry sensitive requests automatically or ask for keys in chat.

---

## 1. Native MCP Endpoint (`/agent/mcp`)

- **Transport:** Stateless Streamable HTTP (`POST https://myaeon.acuity.institute/agent/mcp` on the standard deployment) using JSON-RPC 2.0.
- **Auth:** Sign in with **Acuity.Auth OAuth 2.1** (discovered automatically via `/.well-known/oauth-protected-resource/agent/mcp`), or pass a personal `acy_` Acuity member API key (or deployment static key) via `Authorization: Bearer <token>` or `x-api-key: <token>`.
- **Tools Exposed:**
  1. `get_sky` — Live or dated (`date` or `at`) geocentric sky positions (Sun–Pluto + retrograde + dignities), <= 6° aspects, lunar phase bucket, Earth grounding note, `snapshotSvgUrl`, `snapshotPngUrl`, and non-PII `webLinks`. Optional `includePng: true` (with optional `theme` and `pngWidth`) additionally returns the sky wheel as an inline PNG image content block; leave it off unless a raster image is explicitly needed. Renders `ui://myaeon/sky-snapshot.html` inline when supported.
  2. `search_locations` — Pass `query` to resolve a city to `{ city, nation, latitude, longitude, timezone }`.
  3. `calculate_chart` — Stateless Kerykeion natal + transit snapshot calculation (`includeSvg: false` by default). Requires explicit consent (`confirmed: true, providerConsent: true`). Renders `ui://myaeon/chart-wheel.html` inline for known birth times when supported.
  4. `get_reading_brief` — Assembles validated astronomical facts, synthesis ledger, verified aspect/natal evidence whitelists, persona voice, format contract (including `kind: "theory"` and optional `frame` for comparative traditions), and `webLinks` for text-first agent generation.
  5. `create_web_handoff` — Creates a single-use, 15-minute opaque `/app?handoff=<token>&view=...` URL without putting birth details in URLs.
  6. `synthesize_reading_audio` — **Opt-in only.** Generates Deepgram Aura narration (optional subtle ambience mix) for approved reading or insight prose and returns a temporary playable HTTPS URL (`autoplay: false`) linked to `ui://myaeon/audio-player.html`. Never call unless the user explicitly asks to listen.
- **Resources Exposed (`resources/list`, `resources/read`):**
  - Grounding markdown: `myaeon://grounding/supportive-guidance`, `myaeon://grounding/astrological-framework`, `myaeon://grounding/persona-zeus`, `myaeon://grounding/reading-contracts`, `myaeon://grounding/comparative-traditions`
  - Inline MCP Apps UI (`text/html;profile=mcp-app`): `ui://myaeon/sky-snapshot.html`, `ui://myaeon/chart-wheel.html`, `ui://myaeon/audio-player.html`
- **Prompts Exposed (`prompts/list`, `prompts/get`):**
  - `myaeon_daily_reading`
  - `myaeon_birth_chart_insight`
  - `myaeon_zeus_reflection`
  - `myaeon_comparative_theory`

---

## 2. REST Endpoints (`/agent/v1/*`) & CLI Helper

You can call the REST endpoints directly or via [`../scripts/myaeon-cli.mjs`](../scripts/myaeon-cli.mjs) (env vars: `MYAEON_BASE_URL` defaulting to `https://myaeon.acuity.institute`, `MYAEON_API_KEY` or `ACUITY_API_KEY` for personal `acy_` member keys):

| Method & Path | Auth | Purpose |
|---|---|---|
| `GET /agent/v1/health` | Public | Readiness, `groundingVersion`, `audioEnabled`, `inlineUiResources`, `pdfOffered: false`, `deepseekUsed: false`. |
| `GET /agent/v1/methodology` | Public | Complete machine-readable myAeon methodology, guardrails, personas, and 7-tradition comparative catalog. |
| `GET /agent/v1/sky?date=YYYY-MM-DD&planet=venus` | Public by default (rate-limited) | Current or London-noon (or `?at=ISO`) sky positions, aspects, lunar phase, `snapshotSvgUrl`, `snapshotPngUrl`, and `webLinks`. |
| `GET /agent/v1/sky/snapshot.svg?date=YYYY-MM-DD&theme=dark` | Public by default (rate-limited) | Self-contained SVG wheel snapshot (`dark` or `light`, optional `?planet=`). |
| `GET /agent/v1/sky/snapshot.png?date=YYYY-MM-DD&theme=dark` | Public by default (rate-limited) | Raster PNG of the same wheel (`dark` or `light`, optional `?planet=`, `?at=`). Default 1000 px wide (2x); optional `?width=` (250–2000) or `?scale=` (0.5–4), not both. Use PNG where SVG is not displayed (chat image previews, slides, documents). |
| `GET /agent/v1/locations?q=London` | Bearer / `acy_` Key | Birthplace search returning coordinates and IANA timezone. |
| `POST /agent/v1/chart` | Bearer / `acy_` Key | Stateless Kerykeion natal + transit snapshot calculation. |
| `POST /agent/v1/reading-brief` | Bearer / `acy_` Key | Grounding packet for generating a text-first reading or comparative theory response in chat (`kind`: `today \| full \| natal-profile \| planet-insight \| conversation \| theory`, optional `frame`). |
| `POST /agent/v1/audio` | Bearer / `acy_` Key | **Opt-in only.** Synthesizes reading/insight narration and returns an opaque 30-min capability URL (`autoplay: false`). |
| `GET /agent/v1/audio/<token>.(m4a\|wav)` | Opaque capability token | Streams stored narration with HTTP `Range` seeking support (`206 Partial Content`). |
| `POST /agent/v1/handoff` | Bearer / `acy_` Key | Single-use 15-minute `/app?handoff=<token>&view=...` web launch link. |

For tradition-specific calculation boundaries before interpreting `get_reading_brief` with `frame`, see [`traditions/index.md`](traditions/index.md).

### CLI Examples

Run these examples from the folder containing this skill’s `SKILL.md`. Replace the example date with the requested day. Keep keys in the environment and personal data out of command arguments and logs. Use only a trusted base URL. For a profile, prefer the secured MCP connection. The CLI expects a complete request body when using `--file`. For a personal chart, nest the profile under `birthProfile`.
```bash
node scripts/myaeon-cli.mjs sky --date 2026-12-16 --planet venus
node scripts/myaeon-cli.mjs locations --q "Edinburgh"
node scripts/myaeon-cli.mjs brief --kind today --date 2026-12-16 --focus work --capacity low
node scripts/myaeon-cli.mjs brief --kind theory --frame parashara --date 2026-12-16
```

---

## 3. Personal calculations

Ask only for what is needed. For example, “May I send your birth date to myAeon to check the possible Sun signs for that day? We can also keep this to the general sky.” Permission for a one-off calculation does not cover a saved profile, scheduled reuse or transfer to the app.

For a timed chart, explain the birthplace lookup and calculation before sending details. Use `search_locations({query})` to resolve a town, never a street address. Have the user confirm ambiguous matches. Use `birthProfile` with `birthDate`, local `birthTime` (HH:MM), `timeConfidence`, the selected `location` (city, two-letter nation, latitude, longitude, IANA timezone), `confirmed: true` and `providerConsent: true` only after confirmation. Ask which occurrence of a repeated clock time applies (`dstChoice` earlier or later). If unresolved, fall back to date-only with permission. Never invent coordinates or a noon birth time.

For a brief, pass `preferences.focus` (connection, work, rest, inner) and `preferences.capacity` (low, steady, full) only when chosen. Check the returned date, time basis and evidence before writing.

## 4. Open myAeon

Use a returned public `webLinks.solarViewer` or `webLinks.planetViewer` for exploration. Other supported views may include reading and Zeus. Prefer a simple [app link](https://myaeon.acuity.institute/app) when no matching link is available. Only share trusted HTTPS app URLs. Never put birth details, private prose or credentials in a public link.

For a requested private transfer, explain that myAeon temporarily stores the supplied profile or reading, and that opening the link can load it into the browser session. Obtain permission for that transfer and ensure the delivery is private. Use `create_web_handoff` with the minimum payload.

- For `view: "chart"`, include the confirmed profile only when a wheel is available.
- For `view: "reading"`, send the approved Today or Full text using the live structured `reading` schema, including `mode`, `greeting`, `summary`, `sections` (title, timeframe, body) and `affirmation`. Omit the profile unless needed and authorised.

Share only the exact returned `url` with the reader. Indicate the returned `expiresAt` and single use (normally 15 minutes). Never preview, fetch, log, schedule or reuse the link. When private delivery is unavailable, use the public app instead.

## Recurring readings

1. Check that the host can schedule tasks and whether a background run can access the skill, fresh calculations and the intended private destination. A reminder alone cannot deliver a calculated reading. Offer only supported options. A manual prompt might be “Check today’s sky in myAeon and offer one reflection for work and a two-minute experiment.”
2. Obtain explicit opt-in for the content, cadence, local time, time zone and delivery destination. Use a named zone that follows daylight saving. Reuse choices already made. A daily Today reading, a shorter sky reflection and a weekly Full reading are different choices.
3. Default to general sky. Obtain separate permission for recurring storage and transmission of any birth details. Require host-supported private storage and an authorised reference available to the scheduled run. Never put personal details, keys or handoff tokens in task instructions, titles or notifications. If secure reuse is unavailable, offer a general task or reminder instead and let the user choose.
4. Check existing tasks where possible. If an equivalent routine exists, avoid a duplicate. If uncertain, clarify before adding another. Create or update only the requested host task. Verify the result and report the schedule, destination, next run if supplied, and how to change, pause or cancel it. If the write result is ambiguous, check status before retrying. Never claim an unconfirmed schedule.
5. At each run, derive the calendar date in the agreed time zone. Pass it explicitly as `date` (YYYY-MM-DD). Dated myAeon snapshots use noon Europe/London, distinct from delivery time. Fetch `get_sky` for a short sky reflection or `get_reading_brief` with the chosen `kind` (`today` or `full`) for a structured reading. Use only approved preferences and still-authorised profile access. Check the returned dates and evidence. Write fresh text using [reading formats](reading-formats.md) and [voice guidance](voice-and-guardrails.md), with a public viewer link only when useful. Do not repeat setup or invite another schedule.
6. If a run cannot obtain current data or loses consent, skip the affected reading and explain the gap privately where possible. Never substitute stale facts or silently change a personal reading to a general one. On cancellation, stop recurring access and verify the host’s task status.
