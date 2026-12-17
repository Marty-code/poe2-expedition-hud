# PoE2 Expedition Command HUD — Render edition

A browser-based Expedition farming companion for Path of Exile 2. The Node service serves the HUD and a same-origin poe.ninja market proxy.

## Included tools

- Current Expedition and Grand Expedition reference guide, including Atlas passive choices.
- Build-profile keyword scanner for common Remnant danger modifiers. This is an advisory check, not an automatic build inspector.
- Manual 15-explosive Grand Expedition planning aid.
- Expected-value route calculator comparing estimated Divine value per hour after costs and failure risk. It uses player-entered estimates; it does not invent drop rates or guaranteed returns.
- Live poe.ninja exchange overview for Currency, Expedition, Runes and Verisium, with API-provided sparkline direction and listing/volume context.
- Farming ledger with net profit/hour, run type, strategy, Logbooks, failures, timer and CSV export.
- Browser-local persistence. History and profile settings are stored in the current browser and are not automatically synced between devices.

## Current patch note

The HUD is labelled for PoE2 1.0.0c Hotfix 3 (17 December 2026). Always verify in-game modifier text and the live Atlas. Market prices are estimates and can be stale or difficult to realise, especially for thinly listed items.

## Render settings

- **Service type:** Web Service
- **Runtime:** Node
- **Build command:** `npm install`
- **Start command:** `npm start`
- **Health check path:** `/healthz`
- **Recommended region:** Frankfurt
- **Plan:** Free is sufficient for light personal use; it may spin down after inactivity.

No API key or secret environment variables are required.

## API routes

- `GET /healthz`
- `GET /api/leagues`
- `GET /api/exchange/current/overview?league=<league-id>&type=Currency|Expedition|Runes|Verisium`

The server caches league data for one hour and market responses for five minutes, sends a descriptive User-Agent, and uses conditional ETag/Last-Modified requests when poe.ninja provides them. It only proxies the documented PoE2 economy endpoints and only allows the four categories used by the HUD.

## Deploy

Upload the contents of this folder to the existing GitHub repository connected to Render. Render auto-deploys when the repository receives the commit. Keep the existing Render service and its settings; no new service is required.
