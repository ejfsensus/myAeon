# myAeon External Agent API, Native MCP & Grounded Skill

This document covers myAeon's Turnstile-free external AI integration surface (`/agent/v1/*` and `/agent/mcp`), `/app` deep-linking & PII-safe handoffs, and the portable `skills/myaeon/` Agent Skill package.

## Design Summary

- **Agent-generated text only:** Calling AI assistants fetch validated planetary positions, offline Kerykeion natal/transit calculations, synthesis ledgers, verified aspect/natal evidence whitelists, and myAeon's grounded methodology. The calling assistant generates text-only readings and conversational replies directly in chat using its own LLM.
- **Zero DeepSeek / Deepgram / PDF surface:** External `/agent/*` endpoints never call DeepSeek, never generate Deepgram audio, and never generate or offer PDF readings.
- **Unique Turnstile-free path prefix:** All external REST and MCP routes live under `/agent/*` (handled directly in `server.mjs` ahead of Next.js), kept cleanly isolated from browser `/api/*` routes that enforce Cloudflare Turnstile and same-origin cookies.

---

## Configuration & Cloudflare Turnstile Rules

myAeon supports **Acuity.Auth OAuth 2.1** (RFC 9728 protected-resource discovery for MCP clients) and **`acy_` member API keys** (via `Authorization: Bearer <token>` or `x-api-key: <token>`), following the same contract as `lumenharmony` and `sacred-text-mcp`. Static `MYAEON_AGENT_API_KEYS` remain supported as an optional fallback.

Add to server environment (`.env.local` or Railway service variables):

```bash
# Acuity.Auth OAuth 2.1 + acy_ member API key validation
AUTH_VALIDATE_URL=https://auth.acuity.institute/internal/apikeys/validate
AUTH_VALIDATE_AUTH=replace-with-BYOK_SERVICE_TOKEN_MCP
AUTH_VALIDATE_TIMEOUT=3.0
AUTH_CACHE_TTL=60.0
OAUTH_RESOURCE=https://myaeon.acuity.institute/agent/mcp
OAUTH_AUTHORIZATION_SERVER=https://auth.acuity.institute/api/auth
OAUTH_SCOPES=openid profile offline_access

# Optional static fallback keys (comma-separated, timing-safe verified)
MYAEON_AGENT_API_KEYS=
MYAEON_AGENT_PUBLIC_SKY=true
MYAEON_AGENT_CORS_ORIGINS=
MYAEON_PUBLIC_ORIGIN=https://myaeon.acuity.institute
```

On the `acuity-auth` service, append `https://myaeon.acuity.institute/agent/mcp` to `MCP_RESOURCES` so OAuth 2.1 clients can authorise against myAeon's MCP endpoint.

### RFC 9728 Protected Resource Metadata
- `GET /.well-known/oauth-protected-resource` *(public)*
- `GET /.well-known/oauth-protected-resource/agent/mcp` *(public)*
- Unauthenticated requests to `/agent/mcp` and protected `/agent/v1/*` routes return `401` with `WWW-Authenticate: Bearer realm="myaeon-mcp", resource_metadata="<origin>/.well-known/oauth-protected-resource/agent/mcp"` (and `error="invalid_token"` when a presented credential is rejected). If the validator is unreachable or neither Acuity.Auth nor static keys are configured, requests fail closed with `503`.

### Cloudflare Turnstile / WAF Setup
- **Keep Turnstile active** on `/api/reading`, `/api/reading/*`, `/api/explore/*`, and `/app`.
- **Exclude `/agent/*` and `/.well-known/oauth-protected-resource*` from Turnstile/managed challenges** in Cloudflare WAF (e.g., rule expression `starts_with(http.request.uri.path, "/agent/") or starts_with(http.request.uri.path, "/.well-known/oauth-protected-resource")`), relying instead on Acuity.Auth OAuth 2.1 / API key authentication and built-in per-member rate limiting (`60 req/min` standard, `20 req/min` Kerykeion chart computation, keyed by Acuity `sub`).

---

## REST API (`/agent/v1/*`)

- `GET /agent/v1/health` *(public)* — Readiness, `groundingVersion` (`"3"`), `chartEngineEnabled`, `audioEnabled`, `inlineUiResources`, `mcpEndpoint: "/agent/mcp"`, `skySnapshotEndpoint: "/agent/v1/sky/snapshot.svg"`, `skySnapshotPngEndpoint: "/agent/v1/sky/snapshot.png"`, `pngSnapshotsEnabled`, `audioEndpoint: "/agent/v1/audio"`, `pdfOffered: false`, `deepseekUsed: false`.
- `GET /agent/v1/methodology` *(public)* — Canonical myAeon astrological conventions, personas (`aeon`, `zeus`), hard guardrails, reading contracts, `outputPolicy` (text-first, opt-in audio, inline UI widgets), and the 7-tradition `comparativeTraditions` catalog + `comparativeGuidance`.
- `GET /agent/v1/sky` *(public when `MYAEON_AGENT_PUBLIC_SKY !== "false"`)* — Optional `?date=YYYY-MM-DD` (evaluated at 12:00 `Europe/London`) or `?at=ISO-8601`, plus optional `?planet=<id>`. Returns Sun–Pluto geocentric positions, retrograde flags, elements, modalities, traditional dignities, `<= 6°` aspects, lunar phase + symbolic reflection bucket, Earth grounding note, `snapshotSvgUrl`, `snapshotPngUrl`, and non-PII `webLinks`.
- `GET /agent/v1/sky/snapshot.svg` *(public when `MYAEON_AGENT_PUBLIC_SKY !== "false"`)* — Self-contained `image/svg+xml` planetary wheel snapshot (`?date=YYYY-MM-DD`, `?at=ISO-8601`, `?planet=<id>`, `?theme=dark|light`) with strict CSP (`default-src 'none'; style-src 'unsafe-inline'`).
- `GET /agent/v1/sky/snapshot.png` *(public when `MYAEON_AGENT_PUBLIC_SKY !== "false"`)* — `image/png` raster of the same wheel (`?date=YYYY-MM-DD`, `?at=ISO-8601`, `?planet=<id>`, `?theme=dark|light`, optional `?width=250..2000` or `?scale=0.5..4`; default 1000 px wide). Rendered with `@resvg/resvg-js` using DejaVu fonts (`fonts-dejavu-core` in the `Dockerfile`) so zodiac/planet glyphs render. MCP `get_sky` accepts opt-in `includePng: true` (+ `theme`, `pngWidth`) to also return an `image/png` content block.
- `GET /agent/v1/locations?q=...` *(Bearer required)* — Resolves birthplace query to `{ city, nation, latitude, longitude, timezone }` via shared `server/locations.mjs`.
- `POST /agent/v1/chart` *(Bearer required)* — Stateless Kerykeion natal + transit snapshot calculation (`includeSvg: false` by default). Requires `birthProfile` with `confirmed: true` and `providerConsent: true`. Adds `wheelOmittedReason` if `includeSvg: true` on estimated/unknown birth times.
- `POST /agent/v1/reading-brief` *(Bearer required)* — Assembles validated astronomical facts, `sunFoundation`, `synthesis` ledger, `verifiedAspectStatements`, `verifiedNatalEvidence`, persona instructions, `apiCalculationBoundaryWarnings` (for comparative frames), and `webLinks` for `kind: "today" | "full" | "natal-profile" | "planet-insight" | "conversation" | "theory"` with optional `frame: "myaeon" | "comparative" | "valens" | "1856" | "heindel" | "vedra" | "leo" | "parashara" | "lilly"`.
- `POST /agent/v1/audio` *(Bearer required, opt-in only)* — Synthesizes Deepgram Aura 2 narration (with optional subtle ambience mix via FFmpeg, falling back cleanly to WAV when FFmpeg is absent), enforces `usableGuidance()`, per-member rate limit (`MYAEON_AGENT_AUDIO_RATE_MAX`, default `6/min`), and daily character quota (`MYAEON_AGENT_AUDIO_DAILY_CHARS`, default `40000/day`), returning an opaque 30-minute playable URL (`autoplay: false`).
- `GET / HEAD /agent/v1/audio/<64-hex-token>.(m4a|wav)` *(opaque capability URL)* — Streams stored narration with `Accept-Ranges: bytes`, HTTP `206 Partial Content` seeking, and `416` on invalid ranges so native `<audio>` players work without custom headers.
- `POST /agent/v1/handoff` *(Bearer required)* — Stores a single-use, 15-minute opaque handoff payload (`birthProfile`, calculated `context` with SVGs for `chart`/`reading` views, and/or guardrail-checked agent-written `reading`) and returns `https://myaeon.acuity.institute/app?handoff=<64-hex-token>&view=...` with **zero PII in the URL**. When claiming a reading handoff while `DEEPGRAM_API_KEY` is configured, `POST /api/handoff/claim` automatically signs `audioScript` + `audioAuthorization` for browser playback.

---

## Native Streamable HTTP MCP (`/agent/mcp`)

Send JSON-RPC 2.0 `POST /agent/mcp` requests with `Authorization: Bearer <key>` (`GET` returns `405`, `DELETE` returns `204`):

- **Tools:** `get_sky` (linked to `ui://myaeon/sky-snapshot.html`), `search_locations`, `calculate_chart` (linked to `ui://myaeon/chart-wheel.html`), `get_reading_brief`, `create_web_handoff`, `synthesize_reading_audio` (opt-in only, linked to `ui://myaeon/audio-player.html`)
- **Grounding Resources:** `myaeon://grounding/supportive-guidance`, `myaeon://grounding/astrological-framework`, `myaeon://grounding/persona-zeus`, `myaeon://grounding/reading-contracts`, `myaeon://grounding/comparative-traditions`
- **Inline UI Resources (`text/html;profile=mcp-app`):** `ui://myaeon/sky-snapshot.html`, `ui://myaeon/chart-wheel.html`, `ui://myaeon/audio-player.html` (zero external network/CDN deps, CSP-safe, MCP Apps + OpenAI Apps SDK compatible)
- **Prompts:** `myaeon_daily_reading`, `myaeon_birth_chart_insight`, `myaeon_zeus_reflection`, `myaeon_comparative_theory`

---

## Web App Deep Links & Handoff Claim

- **Non-PII Deep Links (`/app`):**
  - `/app?view=solar&date=2026-12-16&planet=venus&flat=1`
  - `/app?view=reading&mode=today&focus=work&capacity=low&date=2026-12-16`
  - `/app?view=zeus&date=2026-12-16&planet=saturn`
- **Private Handoff Claim:** Visiting `/app?handoff=<token>&view=chart|reading` immediately strips `?handoff=...` via `history.replaceState`, calls same-origin `POST /api/handoff/claim` (deduplicated across React StrictMode mounts), binds the confirmed profile/chart into the browser's `aeon-astrology-user` session, and renders without PDF controls for `agent-handoff` readings.

---

## Portable `myaeon` Agent Skill (`skills/myaeon/`)

Install or point any Agent-Skills-compatible AI client at `skills/myaeon/`:
- [`skills/myaeon/SKILL.md`](../skills/myaeon/SKILL.md)
- [`skills/myaeon/references/astrological-framework.md`](../skills/myaeon/references/astrological-framework.md)
- [`skills/myaeon/references/voice-and-guardrails.md`](../skills/myaeon/references/voice-and-guardrails.md)
- [`skills/myaeon/references/reading-formats.md`](../skills/myaeon/references/reading-formats.md)
- [`skills/myaeon/references/api-and-handoff.md`](../skills/myaeon/references/api-and-handoff.md)
- [`skills/myaeon/references/traditions/index.md`](../skills/myaeon/references/traditions/index.md) *(routing matrix, API boundaries, and 7-tradition corpus: Valens, 1856 Cavalry Officer, Heindel, Vedra, Alan Leo Vol. I, Parashara/Santhanam, William Lilly)*
- [`skills/myaeon/workflows/`](../skills/myaeon/workflows/weigh-a-consideration.md) *(decision workflows: `weigh-a-consideration`, `read-a-nativity`, `time-a-period`, `heliocentric-mentality`, `judge-a-horary`, `diagnose-by-correspondence`)*
- [`skills/myaeon/scripts/myaeon-cli.mjs`](../skills/myaeon/scripts/myaeon-cli.mjs)
