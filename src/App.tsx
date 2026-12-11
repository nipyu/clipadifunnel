import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AdminView } from './components/AdminView';
import { BrandHeader } from './components/BrandHeader';
import { LandingView } from './components/LandingView';
import { MoneyStreamBackground } from './components/MoneyStreamBackground';
import type { FunnelConfig } from './types/funnel';
import { trackFunnelEvent } from './utils/analytics';
import {
  clearFunnelProgress,
  clearLocalConfig,
  fetchRemoteConfig,
  getEffectiveApiEndpoint,
  loadFunnelProgress,
  loadLocalConfig,
  saveFunnelProgress,
  saveLocalConfig,
} from './utils/configPersistence';

type RouteMode = 'funnel' | 'admin';

function readRouteFromPath(): RouteMode {
  return window.location.pathname.startsWith('/admin') ? 'admin' : 'funnel';
}

export function App() {
  const [{ config: initialConfig, hasLocalOverride: initialOverride }] = useState(() =>
    loadLocalConfig()
  );

  const [config, setConfig] = useState<FunnelConfig>(initialConfig);
  const [hasLocalOverride, setHasLocalOverride] = useState<boolean>(initialOverride);
  const [globalSyncStatus, setGlobalSyncStatus] = useState<
    'checking' | 'kv_ready' | 'kv_unbound' | 'local_only'
  >('checking');
  const [route, setRoute] = useState<RouteMode>(() => readRouteFromPath());

  const [hasFinishedVideo, setHasFinishedVideo] = useState<boolean>(() =>
    loadFunnelProgress(initialConfig.landing.videoUrl)
  );

  // Track unique session page view when viewing the funnel
  useEffect(() => {
    if (route === 'funnel') {
      trackFunnelEvent('page_view');
    }
  }, [route]);

  // Persist video completion state for current videoUrl across refreshes
  useEffect(() => {
    if (hasFinishedVideo) {
      saveFunnelProgress({
        hasFinishedVideo: true,
        videoUrl: config.landing.videoUrl,
      });
    }
  }, [hasFinishedVideo, config.landing.videoUrl]);

  // Sync browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      setRoute(readRouteFromPath());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Load live global config from Cloudflare Worker + KV (falls back cleanly to funnelConfig.ts)
  useEffect(() => {
    const endpoint = getEffectiveApiEndpoint(initialConfig);
    if (!endpoint) {
      setGlobalSyncStatus('local_only');
      return;
    }

    let isCancelled = false;
    void fetchRemoteConfig(endpoint)
      .then((result) => {
        if (isCancelled) return;
        if (!result.apiAvailable) {
          setGlobalSyncStatus('local_only');
          return;
        }
        setGlobalSyncStatus(result.kvBound ? 'kv_ready' : 'kv_unbound');
        if (result.config) {
          setConfig(result.config);
          saveLocalConfig(result.config);
          setHasLocalOverride(false);
          setHasFinishedVideo(loadFunnelProgress(result.config.landing.videoUrl));
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setGlobalSyncStatus('local_only');
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [initialConfig]);

  const navigateTo = (nextRoute: RouteMode) => {
    const targetPath = nextRoute === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveConfig = (nextConfig: FunnelConfig, savedGlobally = false) => {
    if (nextConfig.landing.videoUrl !== config.landing.videoUrl) {
      clearFunnelProgress();
      setHasFinishedVideo(false);
    }
    setConfig(nextConfig);
    saveLocalConfig(nextConfig);
    setHasLocalOverride(!savedGlobally);
    if (savedGlobally) {
      setGlobalSyncStatus('kv_ready');
    }
  };

  const handleResetToDefaults = (): FunnelConfig => {
    const defaults = clearLocalConfig();
    if (defaults.landing.videoUrl !== config.landing.videoUrl) {
      clearFunnelProgress();
      setHasFinishedVideo(false);
    }
    setConfig(defaults);
    setHasLocalOverride(false);
    return defaults;
  };

  const isAdmin = route === 'admin';

  return (
    <div
      className={
        isAdmin
          ? 'relative flex min-h-screen flex-col bg-slate-50 text-slate-900 [color-scheme:light]'
          : 'crimson-stage relative flex min-h-screen flex-col text-white'
      }
    >
      {!isAdmin && <MoneyStreamBackground />}
      {!isAdmin && (
        <div
          aria-hidden="true"
          className="crimson-grain pointer-events-none fixed inset-0 z-0"
        />
      )}

      <BrandHeader
        brand={config.brand}
        variant={isAdmin ? 'light' : 'dark'}
        onLogoClick={() => {
          if (isAdmin) {
            navigateTo('funnel');
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        rightSlot={
          isAdmin ? (
            <button
              type="button"
              onClick={() => navigateTo('funnel')}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Funnel
            </button>
          ) : undefined
        }
      />

      <main className="relative z-10 flex-1">
        {isAdmin ? (
          <AdminView
            config={config}
            hasLocalOverride={hasLocalOverride}
            globalSyncStatus={globalSyncStatus}
            onSaveConfig={handleSaveConfig}
            onResetToDefaults={handleResetToDefaults}
            onBackToFunnel={() => navigateTo('funnel')}
          />
        ) : (
          <LandingView
            landing={config.landing}
            finalScreen={config.finalScreen}
            hasFinishedVideo={hasFinishedVideo}
            onVideoEnded={() => {
              setHasFinishedVideo(true);
              trackFunnelEvent('video_complete');
            }}
          />
        )}
      </main>

      <footer
        className={
          isAdmin
            ? 'relative z-10 border-t border-slate-200 bg-white'
            : 'relative z-10 border-t border-white/10 bg-black/30'
        }
      >
        <div
          className={`mx-auto flex max-w-5xl items-center justify-between px-4 py-5 text-xs sm:px-6 ${
            isAdmin ? 'text-slate-500' : 'text-rose-200/45'
          }`}
        >
          <button
            type="button"
            onClick={() => navigateTo(isAdmin ? 'funnel' : 'admin')}
            aria-label={isAdmin ? 'Return to funnel' : 'Open admin passcode'}
            title={isAdmin ? 'Return to funnel' : 'Admin'}
            className={`group flex h-9 w-9 items-center justify-center overflow-hidden rounded-full transition hover:scale-105 focus:outline-none ${
              isAdmin
                ? 'border border-slate-300 bg-slate-100 shadow-xs hover:border-slate-500'
                : 'border border-rose-300/35 bg-black/60 shadow-[0_0_16px_rgba(244,63,94,0.22)] hover:border-rose-300/70'
            }`}
          >
            {config.brand.logoUrl?.trim() ? (
              <img
                src={config.brand.logoUrl}
                alt={config.brand.name || 'Profile'}
                className="h-full w-full object-cover"
              />
            ) : (
              <span
                className={`text-[11px] font-bold ${
                  isAdmin ? 'text-slate-800' : 'text-white'
                }`}
              >
                {(config.brand.name || 'C').slice(0, 1).toUpperCase()}
              </span>
            )}
          </button>
          <span>
            &copy; {new Date().getFullYear()} {config.brand.name || 'Clipadi'}
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
