# PoE2 Expedition Command HUD — Render edition

This package serves the Expedition HUD and its poe.ninja market proxy from one Render Web Service. Open the Render service URL to use the HUD; do not open `public/index.html` as a local file if you want live prices.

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

Upload the contents of this folder to a GitHub repository, then connect that repository to Render using the settings above. Render supplies the `PORT` environment variable automatically.
