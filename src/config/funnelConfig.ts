import type { FunnelConfig } from '../types/funnel';

/**
 * Single source of truth for the Clipadi onboarding funnel.
 *
 * Replace the placeholder `https://pub-your-r2-id.r2.dev/...` URLs with your
 * public HTTPS MP4 links (for example, from Cloudflare R2) directly here or
 * through the `/admin` view and export the updated TypeScript file.
 */
export const funnelConfig: FunnelConfig = {
  brand: {
    name: 'Clipadi',
    tagline: 'Clipper Onboarding',
    logoUrl: '/logo.jpg',
  },
  landing: {
    eyebrow: '',
    headline: 'Start earning today',
    subtext:
      'Watch the short introduction video below to unlock your onboarding modules. This may take 10 minutes and you start earning right away',
    videoUrl: 'https://pub-6eec5da348284daea52cce8ac15e26db.r2.dev/Intro.mp4',
    startButtonLabel: 'Start Now',
  },
  modules: [
    {
      id: 'module-1',
      title: 'How Clipadi Works & What to Expect',
      videoUrl: 'https://pub-6eec5da348284daea52cce8ac15e26db.r2.dev/what%20is%20clipping.mp4',
      paragraphs: [
        'Welcome to your first Clipadi onboarding module. Here we walk through how campaigns are structured, how creators collaborate with brands, and what makes a submission stand out.',
        'Take a moment after watching the video to review the workflow summary below before continuing to the next step.',
      ],
      notes: 'Tip: Keep your notification settings enabled so you never miss new campaign drops.',
    },
    {
      id: 'module-2',
      title: 'Setting Up Your Account & Payout Profile',
      videoUrl: 'https://pub-your-r2-id.r2.dev/clipadi/02-account-setup.mp4',
      paragraphs: [
        'A complete creator profile speeds up approvals and ensures payouts arrive without delays. Double-check that your social handles and payout details match your primary accounts.',
        'Once your profile is configured inside the Clipadi Platform, you can browse active briefs right away.',
      ],
    },
    {
      id: 'module-3',
      title: 'Content Format, Hooks & 16:9 / Vertical Standards',
      videoUrl: 'https://pub-your-r2-id.r2.dev/clipadi/03-content-standards.mp4',
      paragraphs: [
        'Strong openings make the biggest difference in viewer retention. Aim for crisp visuals, clean audio levels, and clear framing in the first three seconds of every clip.',
        'Always verify the target aspect ratio and required captions listed inside each campaign brief before exporting.',
      ],
    },
    {
      id: 'module-4',
      title: 'Submitting Clips & Passing Review Quickly',
      videoUrl: 'https://pub-your-r2-id.r2.dev/clipadi/04-submitting-clips.mp4',
      paragraphs: [
        'Before submitting a link, run through the brief checklist: required tags, brand mentions, audio guidelines, and watermark rules.',
        'Submitting clean, compliant links helps reviewers approve your work faster and keeps your creator score high.',
      ],
    },
    {
      id: 'module-5',
      title: 'Tracking Views, Earnings & Analytics',
      videoUrl: 'https://pub-your-r2-id.r2.dev/clipadi/05-tracking-analytics.mp4',
      paragraphs: [
        'Your dashboard updates performance metrics automatically once your submission is verified. Use these insights to spot which hooks and formats drive the strongest results.',
        'Consistent iteration across campaigns is the fastest way to unlock higher-tier briefs and bonuses.',
      ],
    },
    {
      id: 'module-6',
      title: 'Community Rules, Support & Launch Checklist',
      videoUrl: 'https://pub-your-r2-id.r2.dev/clipadi/06-community-next-steps.mp4',
      paragraphs: [
        'You are almost ready to go live. Join the Clipadi Discord to ask questions, connect with other creators, and stay updated on announcements and new opportunities.',
        'Click Continue below once the video finishes to access your official Clipadi links.',
      ],
      notes: 'All 6 modules complete—your next step is joining the platform and Discord community.',
    },
  ],
  finalScreen: {
    eyebrow: 'Onboarding Complete',
    headline: 'You are ready to start with Clipadi.',
    summary:
      'You have completed every module in this onboarding funnel. Use the links below to open the Clipadi Platform, join our Discord community, and follow us on Instagram.',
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
