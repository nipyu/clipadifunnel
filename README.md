# Clipadi Onboarding Funnel

A dark crimson editorial, mobile-first single-page onboarding funnel built with React, Vite, Tailwind CSS, TypeScript, and a Cloudflare Worker + KV global config API.

## Features

- **Single-Page Video Gate (`/`)**: 9:16 video player (`playsInline`, `preload="metadata"`) with a strict `onEnded` completion gate that unlocks **Start Now** and the **What's Next** action links card directly below it. Clicking **Start Now** smoothly scrolls straight to the **What's Next** section.
- **Admin View (`/admin`)**: Passcode-gated editor (bottom-left circular avatar button) to customize everything on the landing page: brand name/tagline/logo, hero copy, social proof caption, 9:16 video URL, Start Now button label, **What's Next** copy (with rich text formatting), and action link buttons—with one-click **Save Globally** to Cloudflare KV and `src/config/funnelConfig.ts` / JSON export.

## Local Development

```bash
npm install
npm run dev
```

## Building & Deployment

```bash
npm run build
```

- Build output directory: `dist`
- [wrangler.jsonc](wrangler.jsonc) binds `FUNNEL_KV`, routes `/api/*` to [worker/index.ts](worker/index.ts), and serves `index.html` for client-side routes (`not_found_handling: "single-page-application"`).
