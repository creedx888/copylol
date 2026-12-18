// Zero-dependency server: static files + /api/status (Twitch) + /api/config
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(dir, 'public');
const {
  PORT = 3000,
  TWITCH_CLIENT_ID,
  TWITCH_CLIENT_SECRET,
  TWITCH_CHANNEL = 'creedx888',
  DISCORD_INVITE, CONTACT_EMAIL,
} = process.env;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json',
};

// ---- Twitch (app access token, refreshed automatically) ----
let token = null, tokenExp = 0;
async function getToken(force = false) {
  if (!force && token && Date.now() < tokenExp - 60_000) return token;
  const r = await fetch('https://id.twitch.tv/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: TWITCH_CLIENT_ID, client_secret: TWITCH_CLIENT_SECRET, grant_type: 'client_credentials',
    }),
  });
  if (!r.ok) throw new Error(`twitch token ${r.status}`);
  const j = await r.json();
  token = j.access_token; tokenExp = Date.now() + j.expires_in * 1000;
  return token;
}

async function helixStream(retry = true) {
  const r = await fetch(
    `https://api.twitch.tv/helix/streams?user_login=${encodeURIComponent(TWITCH_CHANNEL)}`,
    { headers: { 'Client-Id': TWITCH_CLIENT_ID, Authorization: `Bearer ${await getToken()}` } },
  );
  if (r.status === 401 && retry) { await getToken(true); return helixStream(false); }
  if (!r.ok) throw new Error(`helix ${r.status}`);
  return (await r.json()).data?.[0] ?? null;
}

let statusCache = { at: 0, body: null };
async function getStatus() {
  if (!TWITCH_CLIENT_ID || !TWITCH_CLIENT_SECRET) return { live: false, error: 'not_configured' };
  if (statusCache.body && Date.now() - statusCache.at < 30_000) return statusCache.body;
  try {
    const s = await helixStream();
    const body = s
      ? { live: true, title: s.title, game: s.game_name, viewers: s.viewer_count, startedAt: s.started_at }
      : { live: false };
    statusCache = { at: Date.now(), body: { ...body, checkedAt: new Date().toISOString() } };
  } catch (e) {
    console.error('status error:', e.message);
    // serve last good answer for up to 5 min rather than showing the wrong thing
    if (statusCache.body && Date.now() - statusCache.at < 300_000) return statusCache.body;
    return { live: false, error: 'twitch_unreachable' };
  }
  return statusCache.body;
}

// ---- config.json + live Discord member count (public invite endpoint) ----
let discordCache = { at: 0, count: null };
async function discordCount(invite) {
  if (!invite) return null;
  if (Date.now() - discordCache.at < 600_000) return discordCache.count;
  try {
    const r = await fetch(`https://discord.com/api/v10/invites/${invite}?with_counts=true`);
    if (r.ok) discordCache = { at: Date.now(), count: (await r.json()).approximate_member_count ?? null };
  } catch { /* keep old */ }
  discordCache.at = Date.now();
  return discordCache.count;
}
const fmt = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '')}K` : String(n));

async function getConfig() {
  const cfg = JSON.parse(await readFile(path.join(dir, 'config.json'), 'utf8'));
  // env overrides
  if (DISCORD_INVITE) cfg.discordInvite = DISCORD_INVITE;
  if (CONTACT_EMAIL) cfg.email = CONTACT_EMAIL;
  cfg.channel = TWITCH_CHANNEL;
  const all = [...cfg.main, ...cfg.elsewhere];
  for (const l of all) {
    if (l.icon === 'twitch') { l.url = `https://twitch.tv/${TWITCH_CHANNEL}`; l.handle = `twitch.tv/${TWITCH_CHANNEL}`; }
    if (l.icon === 'discord' && cfg.discordInvite) { l.url = `https://discord.gg/${cfg.discordInvite}`; l.handle = `discord.gg/${cfg.discordInvite}`; }
  }
  const n = await discordCount(cfg.discordInvite);
  if (n) {
    for (const l of all) if (l.icon === 'discord') l.count = fmt(n);
    const s = cfg.stats.find((x) => x.label === 'discord members'); if (s) s.value = fmt(n);
  }
  return cfg;
}

const json = (res, obj, code = 200) => {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
};

if (!TWITCH_CLIENT_ID || !TWITCH_CLIENT_SECRET) console.warn('WARNING: TWITCH_CLIENT_ID / TWITCH_CLIENT_SECRET not set — live status will show "unavailable".');

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/api/status') return json(res, await getStatus());
    if (url.pathname === '/api/config') return json(res, await getConfig());
    if (url.pathname === '/healthz') return json(res, { ok: true });

    const rel = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const file = path.normalize(path.join(PUBLIC, rel));
    if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch (e) {
    if (e.code === 'ENOENT') { res.writeHead(404); return res.end('not found'); }
    console.error(e); json(res, { error: 'server_error' }, 500);
  }
}).listen(PORT, () => console.log(`creed-site on :${PORT} (channel: ${TWITCH_CHANNEL})`));
