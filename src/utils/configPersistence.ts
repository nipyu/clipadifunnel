import { funnelConfig as defaultFunnelConfig } from '../config/funnelConfig';
import type { FunnelConfig } from '../types/funnel';

const STORAGE_KEY = 'clipadi_funnel_config_v6';
const PROGRESS_STORAGE_KEY = 'clipadi_funnel_progress_v2';
const ADMIN_SESSION_KEY = 'clipadi_admin_unlocked_v1';
const ADMIN_PASSCODE_KEY = 'clipadi_admin_passcode_v1';
const DEFAULT_WORKER_API = '/api/funnel-config';

export interface FunnelProgress {
  hasFinishedVideo: boolean;
  videoUrl: string;
}

export interface RemoteFetchResult {
  config: FunnelConfig | null;
  apiAvailable: boolean;
  kvBound: boolean;
}

export interface RemoteSaveResult {
  savedGlobally: boolean;
  reason: 'saved' | 'kv_unbound' | 'no_api';
  message: string;
}

export function loadFunnelProgress(currentVideoUrl: string): boolean {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<FunnelProgress>;
    return Boolean(parsed.hasFinishedVideo && parsed.videoUrl === currentVideoUrl);
  } catch {
    return false;
  }
}

export function saveFunnelProgress(progress: FunnelProgress): void {
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearFunnelProgress(): void {
  try {
    window.localStorage.removeItem(PROGRESS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function cloneConfig(config: FunnelConfig): FunnelConfig {
  return JSON.parse(JSON.stringify(config)) as FunnelConfig;
}

export function isValidFunnelConfig(candidate: unknown): candidate is FunnelConfig {
  if (!candidate || typeof candidate !== 'object') return false;
  const cfg = candidate as Partial<FunnelConfig>;
  return Boolean(
    cfg.brand &&
      typeof cfg.brand.name === 'string' &&
      cfg.landing &&
      typeof cfg.landing.videoUrl === 'string' &&
      cfg.finalScreen &&
      Array.isArray(cfg.finalScreen.redirectButtons)
  );
}

export function normalizeFunnelConfig(
  remote: FunnelConfig,
  preserveBlankPasscode = false
): FunnelConfig {
  const defaults = cloneConfig(defaultFunnelConfig);
  return {
    brand: {
      ...defaults.brand,
      ...(remote.brand ?? {}),
    },
    landing: {
      ...defaults.landing,
      ...(remote.landing ?? {}),
      showSocialProof:
        typeof remote.landing?.showSocialProof === 'boolean'
          ? remote.landing.showSocialProof
          : defaults.landing.showSocialProof,
      socialProofText:
        remote.landing?.socialProofText || defaults.landing.socialProofText,
      startButtonUrl:
        remote.landing?.startButtonUrl ?? defaults.landing.startButtonUrl,
      startButtonSubtext:
        remote.landing?.startButtonSubtext ?? defaults.landing.startButtonSubtext,
      whatsNextHeading:
        remote.landing?.whatsNextHeading ?? defaults.landing.whatsNextHeading,
      whatsNextSubtext:
        remote.landing?.whatsNextSubtext ?? defaults.landing.whatsNextSubtext,
      whatsNextSteps:
        Array.isArray(remote.landing?.whatsNextSteps) &&
        remote.landing.whatsNextSteps.length > 0
          ? remote.landing.whatsNextSteps
          : defaults.landing.whatsNextSteps,
      tutorialGuideImageUrl:
        remote.landing?.tutorialGuideImageUrl ?? defaults.landing.tutorialGuideImageUrl,
    },
    finalScreen: {
      ...defaults.finalScreen,
      ...(remote.finalScreen ?? {}),
      redirectButtons: Array.isArray(remote.finalScreen?.redirectButtons)
        ? remote.finalScreen.redirectButtons
        : defaults.finalScreen.redirectButtons,
    },
    admin: {
      ...defaults.admin,
      ...(remote.admin ?? {}),
      defaultPasscode: preserveBlankPasscode
        ? (remote.admin?.defaultPasscode ?? '')
        : remote.admin?.defaultPasscode || defaults.admin.defaultPasscode,
    },
  };
}

export function loadLocalConfig(): { config: FunnelConfig; hasLocalOverride: boolean } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { config: cloneConfig(defaultFunnelConfig), hasLocalOverride: false };
    }
    const parsed: unknown = JSON.parse(raw);
    if (isValidFunnelConfig(parsed)) {
      return {
        config: normalizeFunnelConfig(parsed),
        hasLocalOverride: true,
      };
    }
  } catch {
    // Fall back to default config on corrupted storage
  }
  return { config: cloneConfig(defaultFunnelConfig), hasLocalOverride: false };
}

export function saveLocalConfig(config: FunnelConfig): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function clearLocalConfig(): FunnelConfig {
  window.localStorage.removeItem(STORAGE_KEY);
  return cloneConfig(defaultFunnelConfig);
}

export function getEffectiveApiEndpoint(config: FunnelConfig): string {
  const envEndpoint = (import.meta.env.VITE_CONFIG_API_URL as string | undefined)?.trim();
  if (envEndpoint) return envEndpoint;
  const custom = config.admin.apiEndpoint?.trim();
  if (custom) return custom;
  return DEFAULT_WORKER_API;
}

export function getEffectiveAdminPasscode(config: FunnelConfig): string {
  const envPasscode = (import.meta.env.VITE_ADMIN_PASSCODE as string | undefined)?.trim();
  if (envPasscode) return envPasscode;
  return config.admin.defaultPasscode || 'clipadi-admin';
}

export function isAdminUnlockedInSession(): boolean {
  try {
    return (
      window.sessionStorage.getItem(ADMIN_SESSION_KEY) === '1' &&
      Boolean(window.sessionStorage.getItem(ADMIN_PASSCODE_KEY))
    );
  } catch {
    return false;
  }
}

export function getSessionAdminPasscode(config: FunnelConfig): string {
  try {
    const saved = window.sessionStorage.getItem(ADMIN_PASSCODE_KEY);
    if (saved) return saved;
  } catch {
    // Ignore storage errors
  }
  return getEffectiveAdminPasscode(config);
}

export function setAdminSessionUnlocked(unlocked: boolean, passcode?: string): void {
  try {
    if (unlocked) {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
      if (passcode) {
        window.sessionStorage.setItem(ADMIN_PASSCODE_KEY, passcode);
      }
    } else {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
      window.sessionStorage.removeItem(ADMIN_PASSCODE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function verifyAdminPasscode(
  passcode: string,
  config: FunnelConfig
): Promise<{ ok: boolean; error?: string }> {
  const trimmed = passcode.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter your admin passcode.' };
  }

  try {
    const response = await fetch('/api/admin/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: trimmed }),
    });
    const contentType = response.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (response.ok && data.ok) {
        return { ok: true };
      }
      return {
        ok: false,
        error: data.error || 'Incorrect passcode.',
      };
    }
  } catch {
    // Worker verify endpoint unavailable locally; fall back to client passcode check
  }

  if (trimmed === getEffectiveAdminPasscode(config)) {
    return { ok: true };
  }
  return {
    ok: false,
    error: 'Incorrect passcode. Check ADMIN_PASSCODE or funnelConfig.ts.',
  };
}

export async function fetchRemoteConfig(endpoint: string): Promise<RemoteFetchResult> {
  if (!endpoint) {
    return { config: null, apiAvailable: false, kvBound: false };
  }

  const response = await fetch(endpoint, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  const contentType = response.headers.get('content-type') || '';
  if (!response.ok || !contentType.includes('application/json')) {
    return { config: null, apiAvailable: false, kvBound: false };
  }

  const data: unknown = await response.json();

  if (data && typeof data === 'object' && 'config' in data) {
    const envelope = data as { config: unknown; kvBound?: boolean };
    if (envelope.config === null) {
      return {
        config: null,
        apiAvailable: true,
        kvBound: Boolean(envelope.kvBound),
      };
    }
    if (isValidFunnelConfig(envelope.config)) {
      return {
        config: normalizeFunnelConfig(envelope.config, true),
        apiAvailable: true,
        kvBound: Boolean(envelope.kvBound ?? true),
      };
    }
  }

  if (isValidFunnelConfig(data)) {
    return {
      config: normalizeFunnelConfig(data, true),
      apiAvailable: true,
      kvBound: true,
    };
  }

  return { config: null, apiAvailable: false, kvBound: false };
}

export async function pushRemoteConfig(
  endpoint: string,
  config: FunnelConfig,
  passcode: string
): Promise<RemoteSaveResult> {
  if (!endpoint) {
    return {
      savedGlobally: false,
      reason: 'no_api',
      message: 'Saved locally in this browser. No remote API endpoint configured.',
    };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Admin-Passcode': passcode,
  };
  const apiToken = (import.meta.env.VITE_CONFIG_API_TOKEN as string | undefined)?.trim();
  if (apiToken) {
    headers.Authorization = `Bearer ${apiToken}`;
  }

  const response = await fetch(endpoint, {
    method: 'PUT',
    headers,
    body: JSON.stringify(config),
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return {
      savedGlobally: false,
      reason: 'no_api',
      message:
        'Saved in this browser for local preview. Deploy with Cloudflare Wrangler to save globally for all users.',
    };
  }

  const body = (await response.json()) as { error?: string };

  if (response.status === 503) {
    return {
      savedGlobally: false,
      reason: 'kv_unbound',
      message:
        body.error ||
        'Saved locally. Bind a KV Namespace named FUNNEL_KV in Cloudflare Dashboard -> Settings -> Bindings to save globally.',
    };
  }

  if (!response.ok) {
    throw new Error(body.error || `Failed to save global config (HTTP ${response.status})`);
  }

  return {
    savedGlobally: true,
    reason: 'saved',
    message: 'Saved globally — all visitors will see these changes immediately.',
  };
}

export function serializeFunnelConfigTs(config: FunnelConfig): string {
  return [
    "import type { FunnelConfig } from '../types/funnel';",
    '',
    `export const funnelConfig: FunnelConfig = ${JSON.stringify(config, null, 2)};`,
    '',
  ].join('\n');
}
