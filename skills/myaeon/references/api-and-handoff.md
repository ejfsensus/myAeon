# myAeon External API, MCP, Web Handoff & Daily Routine Guide

All external agent endpoints live on a dedicated Turnstile-free prefix (`/agent/*`), separate from browser `/api/*` routes.

---

## 1. Native MCP Endpoint (`/agent/mcp`)

- **Transport:** Stateless Streamable HTTP (`POST /agent/mcp`) using JSON-RPC 2.0.
- **Auth:** Sign in with **Acuity.Auth OAuth 2.1** (discovered automatically via `/.well-known/oauth-protected-resource/agent/mcp`), or pass a personal `acy_` Acuity member API key (or deployment static key) via `Authorization: Bearer <token>` or `x-api-key: <token>`.
- **Tools Exposed:**
  1. `get_sky` — Live or dated (`date` or `at`) geocentric sky positions (Sun–Pluto + retrograde + dignities), <= 6° aspects, lunar phase bucket, Earth grounding note, and non-PII `webLinks`.
  2. `search_locations` — Resolve a city query to `{ city, nation, latitude, longitude, timezone }`.
  3. `calculate_chart` — Stateless Kerykeion natal + transit snapshot calculation (`includeSvg: false` by default). Requires explicit consent (`confirmed: true, providerConsent: true`).
  4. `get_reading_brief` — Assembles validated astronomical facts, synthesis ledger, verified aspect/natal evidence whitelists, persona voice, format contract (including `kind: "theory"` and optional `frame` for comparative traditions), and `webLinks` for text-only agent generation.
  5. `create_web_handoff` — Creates a single-use, 15-minute opaque `/app?handoff=<token>&view=...` URL without putting birth details in URLs.
- **Resources Exposed (`resources/list`, `resources/read`):**
  - `myaeon://grounding/supportive-guidance`
  - `myaeon://grounding/astrological-framework`
  - `myaeon://grounding/persona-zeus`
  - `myaeon://grounding/reading-contracts`
  - `myaeon://grounding/comparative-traditions`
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
| `GET /agent/v1/health` | Public | Readiness, `groundingVersion`, `pdfOffered: false`, `deepseekUsed: false`. |
| `GET /agent/v1/methodology` | Public | Complete machine-readable myAeon methodology, guardrails, personas, and 7-tradition comparative catalog. |
| `GET /agent/v1/sky?date=YYYY-MM-DD&planet=venus` | Public by default (rate-limited) | Current or London-noon (or `?at=ISO`) sky positions, aspects, lunar phase, and `webLinks`. |
| `GET /agent/v1/locations?q=London` | Bearer Key | Birthplace search returning coordinates and IANA timezone. |
| `POST /agent/v1/chart` | Bearer Key | Stateless Kerykeion natal + transit snapshot calculation. |
| `POST /agent/v1/reading-brief` | Bearer Key | Mode A grounding packet for generating a text-only reading or comparative theory response in chat (`kind`: `today \| full \| natal-profile \| planet-insight \| conversation \| theory`, optional `frame`). |
| `POST /agent/v1/handoff` | Bearer Key | Single-use 15-minute `/app?handoff=<token>&view=...` web launch link. |

For tradition-specific calculation boundaries before interpreting `get_reading_brief` with `frame`, see [`traditions/index.md`](traditions/index.md).

### CLI Examples
```bash
node skills/myaeon/scripts/myaeon-cli.mjs sky --date 2026-12-16 --planet venus
node skills/myaeon/scripts/myaeon-cli.mjs locations --q "Edinburgh"
node skills/myaeon/scripts/myaeon-cli.mjs brief --kind today --date 2026-12-16 --focus work --capacity low
node skills/myaeon/scripts/myaeon-cli.mjs brief --kind theory --frame parashara --date 2026-12-16
```

---

## 3. UK GDPR Consent Script (Required Before Personal Birth Calls)

Before calling `calculate_chart`, `get_reading_brief` (with `birthProfile`), or `create_web_handoff` (with `birthProfile`), obtain explicit user confirmation:

> *"To calculate your personal chart placements, I need your permission to send your birth date, recorded/estimated time (if known), and birthplace to myAeon's calculation service. I'll generate the written reading directly here in chat without exporting a PDF. Would you like me to proceed?"*

Only pass `confirmed: true` and `providerConsent: true` once the user confirms. Do not fabricate missing times or coordinates.

---

## 4. Web Interface Routing & PII-Safe Handoffs

### Public Non-PII Deep Links (Always Safe to Share)
Never include birth dates, times, or coordinates in any URL query parameter. Use these whitelisted `/app` entry links whenever the user wants the visual sky or starting workspace:
- **Solar System Viewer:** `https://myaeon.acuity.institute/app?view=solar&date=YYYY-MM-DD` (append `&flat=1` for top-down view)
- **Planet Focus Viewer:** `https://myaeon.acuity.institute/app?view=solar&date=YYYY-MM-DD&planet=<id>` (`mercury|venus|earth|mars|jupiter|saturn|uranus|neptune`)
- **Reading Starter:** `https://myaeon.acuity.institute/app?view=reading&mode=today&focus=work&capacity=low&date=YYYY-MM-DD`
- **Zeus Voice/Text Panel:** `https://myaeon.acuity.institute/app?view=zeus&date=YYYY-MM-DD`

### Single-Use Personal Handoff (`create_web_handoff` / `POST /agent/v1/handoff`)
When the user wants to open their **interactive natal/transit wheel** (`view: "chart"`) or inspect an **agent-written reading** inside the myAeon web workspace (`view: "reading"`):
1. Call `create_web_handoff` with `view`, optional `birthProfile`, and optional `reading` (make sure the prose passes all guardrails—no bodily depletion assertions or dietary advice).
2. Share the returned opaque URL (`/app?handoff=<64-hex-token>&view=...`) and note that it expires in **15 minutes** and can be opened **once**.
3. The web app immediately strips the token from the browser bar, binds the profile/chart to a private browser cookie, and renders the workspace without offering PDFs for agent-handed-off readings.

---

## 5. Setting Up a Daily Reading Routine in an AI Service

After a user enjoys their first reading, invite them to pick a recurring cadence:
1. Ask for their preferred time and timezone (e.g., *"Every morning at 8:00 AM London time"*) and cadence (`Today · quick` daily vs. `Full` weekly on Sundays).
2. Confirm whether they want their consented birth details (or date-only Sun sign) and preferred `focus` / `capacity` remembered locally inside their assistant routine/trigger configuration.
3. Each scheduled run should:
   - Resolve today's date in `Europe/London` (`YYYY-MM-DD`).
   - Call `get_reading_brief` (`kind: "today"`, or `"full"` for weekly) with the user's locally stored consented profile/preferences.
   - Generate a fresh, non-repetitive text-only reading directly in chat following `reading-formats.md` and `voice-and-guardrails.md`.
   - Include one concise link to `webLinks.solarViewer` or `webLinks.planetViewer` for that day's sky if they feel like exploring visually.
