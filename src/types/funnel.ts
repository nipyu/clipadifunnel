export type RedirectVariant = 'primary' | 'secondary' | 'outline';

export interface BrandConfig {
  name: string;
  tagline: string;
  logoUrl?: string;
}

export interface LandingConfig {
  headline: string;
  subtext: string;
  showSocialProof: boolean;
  socialProofText: string;
  videoUrl: string;
  startButtonLabel: string;
  startButtonUrl?: string;
  startButtonSubtext?: string;
  whatsNextHeading?: string;
  whatsNextSubtext?: string;
  whatsNextSteps?: string[];
  tutorialGuideImageUrl?: string;
}

export interface RedirectButton {
  id: string;
  label: string;
  url: string;
  variant: RedirectVariant;
  openInNewTab: boolean;
}

export interface FinalScreenConfig {
  eyebrow: string;
  headline: string;
  summary: string;
  redirectButtons: RedirectButton[];
}

export interface AdminSettings {
  defaultPasscode: string;
  apiEndpoint?: string;
}

export interface FunnelConfig {
  brand: BrandConfig;
  landing: LandingConfig;
  finalScreen: FinalScreenConfig;
  admin: AdminSettings;
}

export interface VideoValidationResult {
  isValid: boolean;
  isBlob: boolean;
  isPlaceholder: boolean;
  level: 'ok' | 'warning' | 'error';
  message?: string;
}

export interface AnalyticsTotals {
  pageViews: number;
  videoPlays: number;
  videoCompletes: number;
  ctaClicks: number;
}

export type ButtonClickMap = Record<string, { label: string; clicks: number }>;

export interface DailyAnalyticsEntry extends AnalyticsTotals {
  buttonClicks?: ButtonClickMap;
}

export interface AnalyticsData {
  totals: AnalyticsTotals;
  buttonClicks: ButtonClickMap;
  daily: Record<string, DailyAnalyticsEntry>;
  updatedAt: string | null;
}
