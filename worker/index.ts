interface KVNamespaceLike {
  get(key: string, type: 'json'): Promise<unknown>;
  put(key: string, value: string): Promise<void>;
}

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

interface Env {
  ASSETS: AssetsFetcher;
  FUNNEL_KV?: KVNamespaceLike;
  ADMIN_PASSCODE?: string;
}

interface FunnelConfigShape {
  brand: Record<string, unknown>;
  landing: Record<string, unknown>;
  finalScreen: Record<string, unknown>;
  admin?: {
    defaultPasscode?: string;
    apiEndpoint?: string;
  };
}

interface AnalyticsTotals {
  pageViews: number;
  videoPlays: number;
  videoCompletes: number;
  ctaClicks: number;
}

type ButtonClickMap = Record<string, { label: string; clicks: number }>;

interface DailyAnalyticsEntry extends AnalyticsTotals {
  buttonClicks?: ButtonClickMap;
}

interface AnalyticsData {
  totals: AnalyticsTotals;
  buttonClicks: ButtonClickMap;
  daily: Record<string, DailyAnalyticsEntry>;
  updatedAt: string | null;
}

type AnalyticsEventName =
  | 'page_view'
  | 'video_play'
  | 'video_complete'
  | 'cta_click'
  | 'link_click';

const KV_KEY = 'funnel_config_v1';
const ANALYTICS_KV_KEY = 'funnel_analytics_v1';
const FALLBACK_PASSCODE = 'clipadi-admin';
const MAX_DAILY_ENTRIES = 180;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function emptyTotals(): AnalyticsTotals {
  return {
    pageViews: 0,
    videoPlays: 0,
    videoCompletes: 0,
    ctaClicks: 0,
  };
}

function emptyAnalytics(): AnalyticsData {
  return {
    totals: emptyTotals(),
    buttonClicks: {},
    daily: {},
    updatedAt: null,
  };
}

function isValidConfigShape(candidate: unknown): candidate is FunnelConfigShape {
  if (!candidate || typeof candidate !== 'object') return false;
  const cfg = candidate as Partial<FunnelConfigShape>;
  return Boolean(
    cfg.brand &&
      typeof cfg.brand === 'object' &&
      cfg.landing &&
      typeof cfg.landing === 'object' &&
      cfg.finalScreen &&
      typeof cfg.finalScreen === 'object'
  );
}

function sanitizeForPublic(config: FunnelConfigShape): FunnelConfigShape {
  return {
    ...config,
    admin: {
      apiEndpoint: config.admin?.apiEndpoint ?? '',
      defaultPasscode: '',
    },
  };
}

async function getStoredConfig(env: Env): Promise<FunnelConfigShape | null> {
  if (!env.FUNNEL_KV) return null;
  const raw = await env.FUNNEL_KV.get(KV_KEY, 'json');
  return isValidConfigShape(raw) ? raw : null;
}

async function getStoredAnalytics(env: Env): Promise<AnalyticsData> {
  if (!env.FUNNEL_KV) return emptyAnalytics();
  const raw = await env.FUNNEL_KV.get(ANALYTICS_KV_KEY, 'json');
  if (!raw || typeof raw !== 'object') return emptyAnalytics();
  const parsed = raw as Partial<AnalyticsData>;
  return {
    totals: { ...emptyTotals(), ...(parsed.totals ?? {}) },
    buttonClicks:
      parsed.buttonClicks && typeof parsed.buttonClicks === 'object'
        ? parsed.buttonClicks
        : {},
    daily: parsed.daily && typeof parsed.daily === 'object' ? parsed.daily : {},
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
  };
}

function resolveExpectedPasscode(
  env: Env,
  stored: FunnelConfigShape | null
): string {
  const envPass = env.ADMIN_PASSCODE?.trim();
  if (envPass) return envPass;
  const storedPass = stored?.admin?.defaultPasscode?.trim();
  if (storedPass) return storedPass;
  return FALLBACK_PASSCODE;
}

function incrementAnalyticsBucket(
  bucket: AnalyticsTotals,
  event: Exclude<AnalyticsEventName, 'link_click'>
): void {
  if (event === 'page_view') bucket.pageViews += 1;
  else if (event === 'video_play') bucket.videoPlays += 1;
  else if (event === 'video_complete') bucket.videoCompletes += 1;
  else if (event === 'cta_click') bucket.ctaClicks += 1;
}

function pruneDailyBuckets(
  daily: Record<string, DailyAnalyticsEntry>
): Record<string, DailyAnalyticsEntry> {
  const keys = Object.keys(daily).sort();
  if (keys.length <= MAX_DAILY_ENTRIES) return daily;
  const kept = keys.slice(keys.length - MAX_DAILY_ENTRIES);
  const result: Record<string, DailyAnalyticsEntry> = {};
  for (const key of kept) {
    result[key] = daily[key];
  }
  return result;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/funnel-config') {
      if (request.method === 'GET') {
        const stored = await getStoredConfig(env);
        return jsonResponse({
          config: stored ? sanitizeForPublic(stored) : null,
          kvBound: Boolean(env.FUNNEL_KV),
        });
      }

      if (request.method === 'PUT' || request.method === 'POST') {
        const stored = await getStoredConfig(env);
        const expectedPasscode = resolveExpectedPasscode(env, stored);
        const providedPasscode = (
          request.headers.get('X-Admin-Passcode') ?? ''
        ).trim();

        if (!providedPasscode || providedPasscode !== expectedPasscode) {
          return jsonResponse({ error: 'Invalid admin passcode.' }, 401);
        }

        if (!env.FUNNEL_KV) {
          return jsonResponse(
            {
              error:
                'Cloudflare KV binding FUNNEL_KV is not configured yet. Add a KV Namespace binding named FUNNEL_KV in Cloudflare Dashboard -> Settings -> Bindings.',
            },
            503
          );
        }

        let payload: unknown;
        try {
          payload = await request.json();
        } catch {
          return jsonResponse({ error: 'Invalid JSON payload.' }, 400);
        }

        if (!isValidConfigShape(payload)) {
          return jsonResponse(
            { error: 'Payload does not match FunnelConfig schema.' },
            400
          );
        }

        const nextPasscode =
          payload.admin?.defaultPasscode?.trim() ||
          stored?.admin?.defaultPasscode?.trim() ||
          FALLBACK_PASSCODE;

        const configToStore: FunnelConfigShape = {
          ...payload,
          admin: {
            apiEndpoint: payload.admin?.apiEndpoint ?? '',
            defaultPasscode: nextPasscode,
          },
        };

        await env.FUNNEL_KV.put(KV_KEY, JSON.stringify(configToStore));
        return jsonResponse({
          ok: true,
          config: sanitizeForPublic(configToStore),
          kvBound: true,
        });
      }

      return jsonResponse({ error: 'Method not allowed.' }, 405);
    }

    if (url.pathname === '/api/analytics') {
      if (request.method === 'POST') {
        if (!env.FUNNEL_KV) {
          return jsonResponse({ ok: false, kvBound: false });
        }

        let body: {
          event?: AnalyticsEventName;
          buttonId?: string;
          buttonLabel?: string;
        } = {};
        try {
          body = (await request.json()) as typeof body;
        } catch {
          return jsonResponse({ error: 'Invalid analytics payload.' }, 400);
        }

        const event = body.event;
        if (
          event !== 'page_view' &&
          event !== 'video_play' &&
          event !== 'video_complete' &&
          event !== 'cta_click' &&
          event !== 'link_click'
        ) {
          return jsonResponse({ error: 'Unknown analytics event.' }, 400);
        }

        const data = await getStoredAnalytics(env);
        const todayKey = new Date().toISOString().slice(0, 10);

        if (event === 'link_click') {
          const id = (body.buttonId || '').trim().slice(0, 80);
          if (!id) {
            return jsonResponse({ error: 'Missing buttonId.' }, 400);
          }
          const existing = data.buttonClicks[id];
          const label = (body.buttonLabel || existing?.label || id).trim().slice(0, 100);
          data.buttonClicks[id] = {
            label,
            clicks: (existing?.clicks ?? 0) + 1,
          };

          const dayBucket: DailyAnalyticsEntry = data.daily[todayKey] ?? {
            ...emptyTotals(),
            buttonClicks: {},
          };
          const dayClicks = dayBucket.buttonClicks ?? {};
          const existingDayBtn = dayClicks[id];
          dayClicks[id] = {
            label,
            clicks: (existingDayBtn?.clicks ?? 0) + 1,
          };
          dayBucket.buttonClicks = dayClicks;
          data.daily[todayKey] = dayBucket;
          data.daily = pruneDailyBuckets(data.daily);
        } else {
          incrementAnalyticsBucket(data.totals, event);
          const dayBucket = data.daily[todayKey] ?? emptyTotals();
          incrementAnalyticsBucket(dayBucket, event);
          data.daily[todayKey] = dayBucket;
          data.daily = pruneDailyBuckets(data.daily);
        }

        data.updatedAt = new Date().toISOString();
        await env.FUNNEL_KV.put(ANALYTICS_KV_KEY, JSON.stringify(data));
        return jsonResponse({ ok: true, kvBound: true });
      }

      if (request.method === 'GET' || request.method === 'DELETE') {
        const stored = await getStoredConfig(env);
        const expectedPasscode = resolveExpectedPasscode(env, stored);
        const providedPasscode = (
          request.headers.get('X-Admin-Passcode') ?? ''
        ).trim();

        if (!providedPasscode || providedPasscode !== expectedPasscode) {
          return jsonResponse({ error: 'Invalid admin passcode.' }, 401);
        }

        if (!env.FUNNEL_KV) {
          return jsonResponse({
            analytics: emptyAnalytics(),
            kvBound: false,
          });
        }

        if (request.method === 'DELETE') {
          const reset = emptyAnalytics();
          await env.FUNNEL_KV.put(ANALYTICS_KV_KEY, JSON.stringify(reset));
          return jsonResponse({ analytics: reset, kvBound: true });
        }

        const analytics = await getStoredAnalytics(env);
        return jsonResponse({ analytics, kvBound: true });
      }

      return jsonResponse({ error: 'Method not allowed.' }, 405);
    }

    if (url.pathname === '/api/admin/verify' && request.method === 'POST') {
      const stored = await getStoredConfig(env);
      const expectedPasscode = resolveExpectedPasscode(env, stored);
      let body: { passcode?: string } = {};
      try {
        body = (await request.json()) as { passcode?: string };
      } catch {
        return jsonResponse({ ok: false, error: 'Invalid request body.' }, 400);
      }

      if ((body.passcode ?? '').trim() === expectedPasscode) {
        return jsonResponse({ ok: true, kvBound: Boolean(env.FUNNEL_KV) });
      }
      return jsonResponse({ ok: false, error: 'Incorrect passcode.' }, 401);
    }

    return env.ASSETS.fetch(request);
  },
};
