import type { FunnelConfig } from '../types/funnel';

/**
 * Single source of truth for the Clipadi single-page onboarding funnel.
 *
 * You can edit defaults here or manage everything live in `/admin`
 * (backed globally by Cloudflare KV).
 */
export const funnelConfig: FunnelConfig = {
  brand: {
    name: 'Clipadi',
    tagline: 'Clipper Onboarding',
    logoUrl: '/logo.jpg',
  },
  landing: {
    headline: 'Start earning today',
    subtext:
      'Watch the short introduction video below to unlock your next steps. This may take a few minutes and you can get started right away.',
    showSocialProof: true,
    socialProofText: 'Clipper onboarding • 1 quick video',
    videoUrl: 'https://pub-6eec5da348284daea52cce8ac15e26db.r2.dev/Intro.mp4',
    startButtonLabel: 'Start Now',
  },
  finalScreen: {
    eyebrow: "What's Next",
    headline: 'You are ready to start with Clipadi.',
    summary:
      'Use the links below to open the Clipadi Platform, join our Discord community, and follow us on Instagram.',
    redirectButtons: [
      {
        id: 'btn-platform',
        label: 'Clipadi Platform',
        url: 'https://app.clipadi.com',
        variant: 'primary',
        openInNewTab: true,
      },
      {
        id: 'btn-discord',
        label: 'Clipadi Discord',
        url: 'https://discord.gg/thNE27BDqe',
        variant: 'secondary',
        openInNewTab: true,
      },
      {
        id: 'btn-instagram',
        label: 'Instagram',
        url: 'https://instagram.com/clipadi',
        variant: 'outline',
        openInNewTab: true,
      },
    ],
  },
  admin: {
    defaultPasscode: 'clipadi-admin',
    apiEndpoint: '',
  },
};
