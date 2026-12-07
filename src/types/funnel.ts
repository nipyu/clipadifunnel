export type RedirectVariant = 'primary' | 'secondary' | 'outline';
export type ModuleMediaType = 'video' | 'image';

export interface BrandConfig {
  name: string;
  tagline: string;
  logoUrl?: string;
}

export interface LandingConfig {
  eyebrow: string;
  headline: string;
  subtext: string;
  videoUrl: string;
  startButtonLabel: string;
}

export interface FunnelModule {
  id: string;
  title: string;
  mediaType?: ModuleMediaType;
  videoUrl: string;
  imageUrl?: string;
  imageAlt?: string;
  paragraphs: string[];
  notes?: string;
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
  modules: FunnelModule[];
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
