# Host CREED site

This folder is a standalone copy of the site. Your original project remains in the parent folder as a backup.

## Docker Compose

1. Copy `.env.example` to `.env`.
2. Add your Twitch app Client ID and Client Secret from https://dev.twitch.tv/console.
3. Run `docker compose up -d --build`.
4. Visit `http://<server-ip>:8080` (or the port set with `HOST_PORT`).

The live badge checks Twitch's official Helix streams API on the server every 30 seconds. Keep the Twitch credentials private and set them as environment variables on your host. Without both values, the page will say that Twitch API keys are needed. `TWITCH_CHANNEL` defaults to `creedx888`.

## Node.js

Requires Node.js 20 or newer. Set `TWITCH_CLIENT_ID` and `TWITCH_CLIENT_SECRET`, then run `npm start`. The site listens on port 3000 by default; set `PORT` to change it.
