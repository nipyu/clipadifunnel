import { funnelConfig as defaultFunnelConfig } from '../config/funnelConfig';
import type { FunnelConfig } from '../types/funnel';

const STORAGE_KEY = 'clipadi_funnel_config_v2';
const ADMIN_SESSION_KEY = 'clipadi_admin_unlocked_v1';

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
      Array.isArray(cfg.modules) &&
      cfg.finalScreen &&
      Array.isArray(cfg.finalScreen.redirectButtons)
  );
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
        config: {
          ...cloneConfig(defaultFunnelConfig),
          ...parsed,
          admin: {
            ...defaultFunnelConfig.admin,
            ...(parsed.admin ?? {}),
          },
        },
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
  return config.admin.apiEndpoint?.trim() || '';
}

export function getEffectiveAdminPasscode(config: FunnelConfig): string {
  const envPasscode = (import.meta.env.VITE_ADMIN_PASSCODE as string | undefined)?.trim();
  if (envPasscode) return envPasscode;
  return config.admin.defaultPasscode || 'clipadi-admin';
}

export function isAdminUnlockedInSession(): boolean {
  try {
    return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAdminSessionUnlocked(unlocked: boolean): void {
  try {
    if (unlocked) {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
    } else {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function fetchRemoteConfig(endpoint: string): Promise<FunnelConfig | null> {
  if (!endpoint) return null;
  const response = await fetch(endpoint, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Remote config request failed with status ${response.status}`);
  }
  const data: unknown = await response.json();
  if (!isValidFunnelConfig(data)) {
    throw new Error('Remote config payload did not match FunnelConfig schema.');
  }
  return data;
}

export async function pushRemoteConfig(
  endpoint: string,
  config: FunnelConfig,
  passcode: string
): Promise<void> {
  if (!endpoint) {
    throw new Error('No remote API endpoint is configured.');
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
  if (!response.ok) {
    throw new Error(`Failed to save remote config (HTTP ${response.status})`);
  }
}

export function serializeFunnelConfigTs(config: FunnelConfig): string {
  return [
    "import type { FunnelConfig } from '../types/funnel';",
    '',
    `export const funnelConfig: FunnelConfig = ${JSON.stringify(config, null, 2)};`,
    '',
  ].join('\n');
}
