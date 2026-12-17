'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const PORT = Number(process.env.PORT || 10000);
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const POE_NINJA = 'https://poe.ninja/poe2/api/economy';
const CACHE_TTL_MS = 5 * 60 * 1000;
const LEAGUE_TTL_MS = 60 * 60 * 1000;
const ALLOWED_TYPES = new Set(['Currency', 'Expedition', 'Runes', 'Verisium']);
const cache = new Map();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function sendJson(res, status, value, extra = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extra
  });
  res.end(JSON.stringify(value));
}

async function cachedPoeNinja(url, key, ttl) {
  const now = Date.now();
  const existing = cache.get(key);
  if (existing && now - existing.savedAt < ttl) {
    return { data: existing.data, cache: 'HIT', savedAt: existing.savedAt };
  }

  const headers = {
    'Accept': 'application/json',
    'User-Agent': 'PoE2-Expedition-Command-HUD/1.1.0 (community farming companion)'
  };
  if (existing?.etag) headers['If-None-Match'] = existing.etag;
  if (existing?.lastModified) headers['If-Modified-Since'] = existing.lastModified;

  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(15000)
  });

  if (response.status === 304 && existing) {
    existing.savedAt = now;
    return { data: existing.data, cache: 'REVALIDATED', savedAt: now };
  }
  if (!response.ok) {
    const err = new Error(`poe.ninja returned HTTP ${response.status}`);
    err.status = response.status;
    throw err;
  }

  const data = await response.json();
  const entry = {
    data,
    savedAt: now,
    etag: response.headers.get('etag'),
    lastModified: response.headers.get('last-modified')
  };
  cache.set(key, entry);
  return { data, cache: 'MISS', savedAt: now };
}

async function handleApi(req, res, url) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed' }, { Allow: 'GET' });
  }

  try {
    if (url.pathname === '/api/leagues') {
      const result = await cachedPoeNinja(`${POE_NINJA}/leagues`, 'leagues', LEAGUE_TTL_MS);
      return sendJson(res, 200, result.data, {
        'X-Market-Cache': result.cache,
        'X-Market-Updated': new Date(result.savedAt).toISOString()
      });
    }

    if (url.pathname === '/api/exchange/current/overview') {
      const league = url.searchParams.get('league');
      const type = url.searchParams.get('type');
      if (!league || league.length > 120) return sendJson(res, 400, { error: 'A valid league is required.' });
      if (!ALLOWED_TYPES.has(type)) return sendJson(res, 400, { error: 'Unsupported market category.' });

      const upstream = new URL(`${POE_NINJA}/exchange/current/overview`);
      upstream.searchParams.set('league', league);
      upstream.searchParams.set('type', type);
      const key = `market:${league}:${type}`;
      const result = await cachedPoeNinja(upstream.toString(), key, CACHE_TTL_MS);
      return sendJson(res, 200, result.data, {
        'X-Market-Cache': result.cache,
        'X-Market-Updated': new Date(result.savedAt).toISOString()
      });
    }

    return sendJson(res, 404, { error: 'API route not found.' });
  } catch (error) {
    console.error('Market proxy error:', error.message);
    const status = error.status && error.status >= 400 && error.status < 600 ? error.status : 502;
    return sendJson(res, status, {
      error: 'Market data could not be retrieved from poe.ninja.',
      detail: error.name === 'TimeoutError' ? 'Upstream request timed out.' : error.message
    });
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (url.pathname.startsWith('/api/')) return handleApi(req, res, url);
  if (url.pathname === '/healthz') return sendJson(res, 200, { ok: true, service: 'poe2-expedition-hud' });

  const requested = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  const filePath = path.resolve(PUBLIC_DIR, requested);
  if (!filePath.startsWith(PUBLIC_DIR + path.sep) && filePath !== path.join(PUBLIC_DIR, 'index.html')) {
    return sendJson(res, 403, { error: 'Forbidden' });
  }

  fs.readFile(filePath, (error, content) => {
    if (error) return sendJson(res, 404, { error: 'Not found' });
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': filePath.endsWith('.html') ? 'no-cache' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(content);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`PoE2 Expedition HUD listening on ${PORT}`);
});
