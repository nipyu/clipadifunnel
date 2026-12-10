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
    startButtonLabel: 'Watch Tutorials Now',
    startButtonUrl: 'https://clipadi.com/signup?ref=J6PB8PKW&role=CLIPPER',
    startButtonSubtext:
      'It takes only 15-20 minutes of your life to unlock new money skill.',
    whatsNextHeading: "What's next ?",
    whatsNextSubtext:
      "Everything is free — you don't need to pay at any stage of making money here.",
    whatsNextSteps: [
      'Click below button',
      'Create account in the platform',
      'Go to Tutorials tab',
    ],
    tutorialGuideImageUrl: '/tutorial-guide.jpg',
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
