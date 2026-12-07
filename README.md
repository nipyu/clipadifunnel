# Clipadi Onboarding Funnel

A dark crimson editorial, mobile-first onboarding funnel built with React, Vite, Tailwind CSS, TypeScript, and a Cloudflare Worker + KV global config API.

## Features

- **Opening Video Gate (`/`)**: 9:16 video player (`playsInline`, `preload="metadata"`) with a strict `onEnded` completion gate before **Start Now** unlocks.
- **Sticky Progress Bar & Module Flow**: Displays `Module X of Y` and live completion percentage as each module's 9:16 video finishes (`onEnded`), revealing **Replay Video** and unlocking **Continue**.
- **Final Completion Screen**: Configurable summary and redirect buttons (Platform, Discord, Instagram, or custom links).
- **Admin View (`/admin`)**: Passcode-gated editor (bottom-left circular avatar button) for brand info, landing page & opening video (**Landing & Brand** tab), module CRUD + ordering, final redirect buttons, one-click **Save Globally** to Cloudflare KV, and `src/config/funnelConfig.ts` / JSON export.

## Local Development

```bash
npm install
npm run dev
```

## Global Admin Persistence (Cloudflare KV)

The Worker in [worker/index.ts](worker/index.ts) exposes `/api/funnel-config` and `/api/admin/verify` alongside the static SPA assets:

1. Deploy the project with `npm run build` and `npx wrangler deploy` (or via Cloudflare Workers Builds connected to `main`).
2. In the **Cloudflare Dashboard**, open **Workers & Pages** → **clipadifunnel** → **Settings** → **Bindings** → **Add** → **KV Namespace**:
   - **Variable name:** `FUNNEL_KV`
   - **KV namespace:** create or select a KV namespace (e.g. `clipadifunnel-config`)
3. *(Optional)* Under **Settings** → **Variables and Secrets**, set `ADMIN_PASSCODE` to override the default passcode (`clipadi-admin`).

Once `FUNNEL_KV` is bound, clicking **Save Globally** in `/admin` immediately updates the funnel for all visitors on every device.

## Building

```bash
npm run build
```

- Build output directory: `dist`
- [wrangler.jsonc](wrangler.jsonc) routes `/api/*` to [worker/index.ts](worker/index.ts) and serves `index.html` for client-side routes (`not_found_handling: "single-page-application"`).
