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
  modules: unknown[];
  finalScreen: Record<string, unknown>;
  admin?: {
    defaultPasscode?: string;
    apiEndpoint?: string;
  };
}

const KV_KEY = 'funnel_config_v1';
const FALLBACK_PASSCODE = 'clipadi-admin';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function isValidConfigShape(candidate: unknown): candidate is FunnelConfigShape {
  if (!candidate || typeof candidate !== 'object') return false;
  const cfg = candidate as Partial<FunnelConfigShape>;
  return Boolean(
    cfg.brand &&
      typeof cfg.brand === 'object' &&
      cfg.landing &&
      typeof cfg.landing === 'object' &&
      Array.isArray(cfg.modules) &&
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
