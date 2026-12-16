# myAeon External Agent API, Native MCP & Grounded Skill

This document covers myAeon's Turnstile-free external AI integration surface (`/agent/v1/*` and `/agent/mcp`), `/app` deep-linking & PII-safe handoffs, and the portable `skills/myaeon/` Agent Skill package.

## Design Summary

- **Agent-generated text only:** Calling AI assistants fetch validated planetary positions, offline Kerykeion natal/transit calculations, synthesis ledgers, verified aspect/natal evidence whitelists, and myAeon's grounded methodology. The calling assistant generates text-only readings and conversational replies directly in chat using its own LLM.
- **Zero DeepSeek / Deepgram / PDF surface:** External `/agent/*` endpoints never call DeepSeek, never generate Deepgram audio, and never generate or offer PDF readings.
- **Unique Turnstile-free path prefix:** All external REST and MCP routes live under `/agent/*` (handled directly in `server.mjs` ahead of Next.js), kept cleanly isolated from browser `/api/*` routes that enforce Cloudflare Turnstile and same-origin cookies.

---

## Configuration & Cloudflare Turnstile Rules

Add to server environment (`.env.local` or Railway service variables):

```bash
MYAEON_AGENT_API_KEYS=replace-with-long-random-secret-key
MYAEON_AGENT_PUBLIC_SKY=true
MYAEON_AGENT_CORS_ORIGINS=
MYAEON_PUBLIC_ORIGIN=https://myaeon.acuity.institute
```

### Cloudflare Turnstile / WAF Setup
- **Keep Turnstile active** on `/api/reading`, `/api/reading/*`, `/api/explore/*`, and `/app`.
- **Exclude `/agent/*` from Turnstile/managed challenges** in Cloudflare WAF (e.g., rule expression `starts_with(http.request.uri.path, "/agent/")`), relying instead on `Authorization: Bearer <key>` authentication and built-in per-client rate limiting (`60 req/min` standard, `20 req/min` Kerykeion chart computation).

---

## REST API (`/agent/v1/*`)

- `GET /agent/v1/health` *(public)* — Readiness, `groundingVersion` (`"2"`), `chartEngineEnabled`, `mcpEndpoint: "/agent/mcp"`, `pdfOffered: false`, `deepseekUsed: false`.
- `GET /agent/v1/methodology` *(public)* — Canonical myAeon astrological conventions, personas (`aeon`, `zeus`), hard guardrails, text-only reading contracts, and the 7-tradition `comparativeTraditions` catalog + `comparativeGuidance`.
- `GET /agent/v1/sky` *(public when `MYAEON_AGENT_PUBLIC_SKY !== "false"`)* — Optional `?date=YYYY-MM-DD` (evaluated at 12:00 `Europe/London`) or `?at=ISO-8601`, plus optional `?planet=<id>`. Returns Sun–Pluto geocentric positions, retrograde flags, elements, modalities, traditional dignities, `<= 6°` aspects, lunar phase + symbolic reflection bucket, Earth grounding note, and non-PII `webLinks`.
- `GET /agent/v1/locations?q=...` *(Bearer required)* — Resolves birthplace query to `{ city, nation, latitude, longitude, timezone }` via shared `server/locations.mjs`.
- `POST /agent/v1/chart` *(Bearer required)* — Stateless Kerykeion natal + transit snapshot calculation (`includeSvg: false` by default). Requires `birthProfile` with `confirmed: true` and `providerConsent: true`.
- `POST /agent/v1/reading-brief` *(Bearer required)* — Assembles validated astronomical facts, `sunFoundation`, `synthesis` ledger, `verifiedAspectStatements`, `verifiedNatalEvidence`, persona instructions, `apiCalculationBoundaryWarnings` (for comparative frames), and `webLinks` for `kind: "today" | "full" | "natal-profile" | "planet-insight" | "conversation" | "theory"` with optional `frame: "myaeon" | "comparative" | "valens" | "1856" | "heindel" | "vedra" | "leo" | "parashara" | "lilly"`.
- `POST /agent/v1/handoff` *(Bearer required)* — Stores a single-use, 15-minute opaque handoff payload (`birthProfile`, calculated `context` with SVGs, and/or guardrail-checked agent-written `reading`) and returns `https://myaeon.acuity.institute/app?handoff=<64-hex-token>&view=...` with **zero PII in the URL**.

---

## Native Streamable HTTP MCP (`/agent/mcp`)

Send JSON-RPC 2.0 `POST /agent/mcp` requests with `Authorization: Bearer <key>` (`GET` returns `405`, `DELETE` returns `204`):

- **Tools:** `get_sky`, `search_locations`, `calculate_chart`, `get_reading_brief`, `create_web_handoff`
- **Resources:** `myaeon://grounding/supportive-guidance`, `myaeon://grounding/astrological-framework`, `myaeon://grounding/persona-zeus`, `myaeon://grounding/reading-contracts`, `myaeon://grounding/comparative-traditions`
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
