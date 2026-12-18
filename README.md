# CREED site (v2)

Retro "desktop" links page: draggable-looking windows, desktop icons, Windows-style taskbar with
live Twitch status, theme toggle (moon), stream mute toggle (speaker) and a clock with date.

## Environment variables
| Variable | Required | What it does |
|---|---|---|
| `TWITCH_CLIENT_ID` | yes* | Twitch app Client ID |
| `TWITCH_CLIENT_SECRET` | yes* | Twitch app Client Secret |
| `TWITCH_CHANNEL` | no (default `creedx888`) | channel to check + embed |
| `DISCORD_INVITE` | no | invite code → live Discord member count |
| `CONTACT_EMAIL` | no | overrides the email in `config.json` |
| `HOST_PORT` | no (default 8080) | port on the host |

*Without them the page still works but shows "status unavailable".

## Get Twitch credentials
1. Go to https://dev.twitch.tv/console → **Register Your Application**.
2. Name: anything. OAuth Redirect URL: `http://localhost`. Category: Website Integration. Client Type: **Confidential**.
3. Open the app → copy **Client ID** → **New Secret** → copy the secret.

## Deploy with Portainer
1. Push this folder to a GitHub repo (`.env` is git-ignored — never commit your secret).
2. Portainer → **Stacks → Add stack → Repository**. Repo URL, compose path `docker-compose.yml`.
3. Under **Environment variables** add `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET` (+ optional ones). **Deploy**.
4. Visit `http://<server-ip>:8080`. Test: `curl http://<server-ip>:8080/api/status` →
   `{"live":false,...}` (or `true` when streaming). `{"error":"not_configured"}` = keys missing;
   `twitch_unreachable` = wrong keys / no outbound internet (check container logs).

Put Nginx Proxy Manager / Traefik / Cloudflare Tunnel in front for HTTPS and your domain.
The Twitch embed uses the page's own hostname as `parent`, so any domain works.

## Customize
Edit `config.json`: name, handles, links, counts, stats. Replace `public/avatar.svg` with your own
picture (set `"avatar": "avatar.png"` and drop the file in `public/`). Follower counts are manual because
Twitch only reports them to the broadcaster's own login token; the Discord count is automatic if `DISCORD_INVITE` is set.

Local run: `TWITCH_CLIENT_ID=... TWITCH_CLIENT_SECRET=... node server.js` → http://localhost:3000
