# Clipadi Onboarding Funnel

A dark crimson editorial, mobile-first onboarding funnel built with React, Vite, Tailwind CSS, and TypeScript.

## Features

- **Opening Video Gate (`/`)**: 16:9 video player (`playsInline`, `preload="metadata"`) with a strict `onEnded` completion gate before **Start Now** unlocks.
- **Sticky Progress Bar & Module Flow**: Displays `Module X of Y` and live completion percentage as each module's 16:9 video finishes (`onEnded`), revealing **Replay Video** and unlocking **Continue**.
- **Final Completion Screen**: Configurable summary and redirect buttons (Platform, Discord, Instagram, or custom links).
- **Admin View (`/admin`)**: Passcode-gated editor for brand info, landing page & opening video, module CRUD + ordering, final redirect buttons, local browser persistence, optional remote REST/Worker sync, and one-click `src/config/funnelConfig.ts` / JSON export.

## Local Development

```bash
npm install
npm run dev
```

## Configuration & Video URLs

All default funnel content lives in `src/config/funnelConfig.ts`.

- Always use public `https://` MP4 URLs (such as Cloudflare R2 public URLs) so every mobile and desktop device loads videos reliably.
- Never commit `blob:` URLs—both the Admin UI and video player explicitly warn against them.

### Admin Passcode & Optional Remote API

Copy `.env.example` to `.env` if you want to customize environment variables:

- `VITE_ADMIN_PASSCODE`: Overrides the fallback passcode in `src/config/funnelConfig.ts` (`clipadi-admin`).
- `VITE_CONFIG_API_URL`: Optional REST/Cloudflare Worker endpoint supporting `GET` (load config) and `PUT` (publish config from `/admin`).
- `VITE_CONFIG_API_TOKEN`: Optional Bearer token sent in `Authorization` on `PUT`.

## Building & Cloudflare Deployment

```bash
npm run build
```

- Build output directory: `dist`
- [wrangler.jsonc](wrangler.jsonc) configures `assets.not_found_handling = "single-page-application"` so direct navigation to `/admin` works cleanly with `npx wrangler deploy` (and Cloudflare Pages automatically serves `index.html` for SPA routes).
