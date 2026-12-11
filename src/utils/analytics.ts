import type { AnalyticsData } from '../types/funnel';

export type AnalyticsEventName =
  | 'page_view'
  | 'video_play'
  | 'video_complete'
  | 'cta_click'
  | 'link_click';

const SESSION_TRACKED_KEY = 'clipadi_tracked_events_v1';
const SESSION_DEDUPE_EVENTS = new Set<AnalyticsEventName>([
  'page_view',
  'video_play',
  'video_complete',
]);

function hasTrackedInSession(event: AnalyticsEventName): boolean {
  try {
    const raw = window.sessionStorage.getItem(SESSION_TRACKED_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw) as unknown;
    return Array.isArray(list) && list.includes(event);
  } catch {
    return false;
  }
}

function markTrackedInSession(event: AnalyticsEventName): void {
  try {
    const raw = window.sessionStorage.getItem(SESSION_TRACKED_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const list = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
    if (!list.includes(event)) {
      list.push(event);
      window.sessionStorage.setItem(SESSION_TRACKED_KEY, JSON.stringify(list));
    }
  } catch {
    // Ignore storage errors
  }
}

export function trackFunnelEvent(
  event: AnalyticsEventName,
  meta?: { buttonId?: string; buttonLabel?: string }
): void {
  if (SESSION_DEDUPE_EVENTS.has(event)) {
    if (hasTrackedInSession(event)) return;
    markTrackedInSession(event);
  }

  const payload = JSON.stringify({
    event,
    ...(meta?.buttonId ? { buttonId: meta.buttonId } : {}),
    ...(meta?.buttonLabel ? { buttonLabel: meta.buttonLabel } : {}),
  });

  // Use sendBeacon when available so external link navigations never cancel the request
  if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    try {
      const blob = new Blob([payload], { type: 'application/json' });
      if (navigator.sendBeacon('/api/analytics', blob)) {
        return;
      }
    } catch {
      // Fall back to fetch keepalive below
    }
  }

  void fetch('/api/analytics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload,
    keepalive: true,
  }).catch(() => {
    // Silently ignore network errors or local Vite dev where Worker isn't mounted
  });
}

export async function fetchAdminAnalytics(passcode: string): Promise<{
  analytics: AnalyticsData;
  kvBound: boolean;
  apiAvailable: boolean;
}> {
  const response = await fetch('/api/analytics', {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'X-Admin-Passcode': passcode,
    },
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return {
      analytics: {
        totals: { pageViews: 0, videoPlays: 0, videoCompletes: 0, ctaClicks: 0 },
        buttonClicks: {},
        daily: {},
        updatedAt: null,
      },
      kvBound: false,
      apiAvailable: false,
    };
  }

  const body = (await response.json()) as {
    analytics?: AnalyticsData;
    kvBound?: boolean;
    error?: string;
  };

  if (!response.ok) {
    throw new Error(body.error || `Failed to load analytics (HTTP ${response.status})`);
  }

  return {
    analytics: body.analytics ?? {
      totals: { pageViews: 0, videoPlays: 0, videoCompletes: 0, ctaClicks: 0 },
      buttonClicks: {},
      daily: {},
      updatedAt: null,
    },
    kvBound: Boolean(body.kvBound),
    apiAvailable: true,
  };
}

export async function resetAdminAnalytics(passcode: string): Promise<AnalyticsData> {
  const response = await fetch('/api/analytics', {
    method: 'DELETE',
    headers: {
      Accept: 'application/json',
      'X-Admin-Passcode': passcode,
    },
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Analytics API is only available when deployed on Cloudflare.');
  }

  const body = (await response.json()) as {
    analytics?: AnalyticsData;
    error?: string;
  };

  if (!response.ok) {
    throw new Error(body.error || `Failed to reset analytics (HTTP ${response.status})`);
  }

  return (
    body.analytics ?? {
      totals: { pageViews: 0, videoPlays: 0, videoCompletes: 0, ctaClicks: 0 },
      buttonClicks: {},
      daily: {},
      updatedAt: null,
    }
  );
}
