import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AdminView } from './components/AdminView';
import { BrandHeader } from './components/BrandHeader';
import { FinalCompletionView } from './components/FinalCompletionView';
import { LandingView } from './components/LandingView';
import { ModuleView } from './components/ModuleView';
import { StickyProgressBar } from './components/StickyProgressBar';
import type { FunnelConfig } from './types/funnel';
import {
  clearFunnelProgress,
  clearLocalConfig,
  fetchRemoteConfig,
  getEffectiveApiEndpoint,
  loadFunnelProgress,
  loadLocalConfig,
  saveFunnelProgress,
  saveLocalConfig,
  type PersistedFunnelStep,
} from './utils/configPersistence';

type RouteMode = 'funnel' | 'admin';

function readRouteFromPath(): RouteMode {
  return window.location.pathname.startsWith('/admin') ? 'admin' : 'funnel';
}

export function App() {
  const [{ config: initialConfig, hasLocalOverride: initialOverride }] = useState(() =>
    loadLocalConfig()
  );
  const [initialProgress] = useState(() =>
    loadFunnelProgress(initialConfig.modules)
  );

  const [config, setConfig] = useState<FunnelConfig>(initialConfig);
  const [hasLocalOverride, setHasLocalOverride] = useState<boolean>(initialOverride);
  const [globalSyncStatus, setGlobalSyncStatus] = useState<
    'checking' | 'kv_ready' | 'kv_unbound' | 'local_only'
  >('checking');
  const [route, setRoute] = useState<RouteMode>(() => readRouteFromPath());

  // Persisted user funnel progression state (survives page refresh)
  const [step, setStep] = useState<PersistedFunnelStep>(initialProgress.step);
  const [hasFinishedOpeningVideo, setHasFinishedOpeningVideo] = useState<boolean>(
    initialProgress.hasFinishedOpeningVideo
  );
  const [currentModuleIndex, setCurrentModuleIndex] = useState<number>(
    initialProgress.currentModuleIndex
  );
  const [completedModuleIds, setCompletedModuleIds] = useState<string[]>(
    initialProgress.completedModuleIds
  );
  const [hasCompletedFunnel, setHasCompletedFunnel] = useState<boolean>(
    initialProgress.hasCompletedFunnel
  );

  // Sync user progress to localStorage whenever it changes
  useEffect(() => {
    saveFunnelProgress({
      step,
      hasFinishedOpeningVideo,
      currentModuleIndex,
      currentModuleId: config.modules[currentModuleIndex]?.id ?? null,
      completedModuleIds,
      hasCompletedFunnel,
    });
  }, [
    step,
    hasFinishedOpeningVideo,
    currentModuleIndex,
    completedModuleIds,
    hasCompletedFunnel,
    config.modules,
  ]);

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
          const remoteConfig = result.config;
          setConfig(remoteConfig);
          saveLocalConfig(remoteConfig);
          setHasLocalOverride(false);

          // Reconcile current module index if modules changed remotely
          const synced = loadFunnelProgress(remoteConfig.modules);
          setCurrentModuleIndex(synced.currentModuleIndex);
          if (remoteConfig.modules.length === 0 && synced.step === 'module') {
            setStep('landing');
          }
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
      setHasFinishedOpeningVideo(false);
    }
    setConfig(nextConfig);
    saveLocalConfig(nextConfig);
    setHasLocalOverride(!savedGlobally);
    if (savedGlobally) {
      setGlobalSyncStatus('kv_ready');
    }

    if (nextConfig.modules.length === 0) {
      setStep('landing');
      setCurrentModuleIndex(0);
    } else if (currentModuleIndex >= nextConfig.modules.length) {
      setCurrentModuleIndex(nextConfig.modules.length - 1);
    }
  };

  const handleResetToDefaults = (): FunnelConfig => {
    const defaults = clearLocalConfig();
    setConfig(defaults);
    setHasLocalOverride(false);
    return defaults;
  };

  const handleStartModules = () => {
    if (config.modules.length === 0) return;
    setCurrentModuleIndex(0);
    setStep('module');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMarkModuleCompleted = (moduleId: string) => {
    setCompletedModuleIds((prev) =>
      prev.includes(moduleId) ? prev : [...prev, moduleId]
    );
  };

  const handleContinueModule = () => {
    const active = config.modules[currentModuleIndex];
    if (active) {
      handleMarkModuleCompleted(active.id);
    }
    if (currentModuleIndex < config.modules.length - 1) {
      setCurrentModuleIndex((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setHasCompletedFunnel(true);
      setStep('complete');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePreviousModule = () => {
    if (currentModuleIndex > 0) {
      setCurrentModuleIndex((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBackToLanding = () => {
    setStep('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRestartFunnel = () => {
    const reset = clearFunnelProgress();
    setStep(reset.step);
    setHasFinishedOpeningVideo(reset.hasFinishedOpeningVideo);
    setCurrentModuleIndex(reset.currentModuleIndex);
    setCompletedModuleIds(reset.completedModuleIds);
    setHasCompletedFunnel(reset.hasCompletedFunnel);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeModule = config.modules[currentModuleIndex];
  const isActiveModuleCompleted = activeModule
    ? completedModuleIds.includes(activeModule.id)
    : false;

  const completedCountInCurrentModules = config.modules.filter((mod) =>
    completedModuleIds.includes(mod.id)
  ).length;

  return (
    <div className="crimson-stage relative flex min-h-screen flex-col text-white">
      <div
        aria-hidden="true"
        className="crimson-grain pointer-events-none fixed inset-0 z-0"
      />

      {route === 'funnel' && step === 'module' && activeModule ? (
        <StickyProgressBar
          brandName={config.brand.name || 'Clipadi'}
          currentModuleNumber={currentModuleIndex + 1}
          totalModules={config.modules.length}
          completedCount={completedCountInCurrentModules}
          onExitToStart={handleBackToLanding}
        />
      ) : (
        <BrandHeader
          brand={config.brand}
          onLogoClick={() => {
            if (route === 'admin') {
              navigateTo('funnel');
            } else {
              handleBackToLanding();
            }
          }}
          rightSlot={
            route === 'admin' ? (
              <button
                type="button"
                onClick={() => navigateTo('funnel')}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-rose-100 transition hover:bg-white/10 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Funnel
              </button>
            ) : undefined
          }
        />
      )}

      <main className="relative z-10 flex-1">
        {route === 'admin' ? (
          <AdminView
            config={config}
            hasLocalOverride={hasLocalOverride}
            globalSyncStatus={globalSyncStatus}
            onSaveConfig={handleSaveConfig}
            onResetToDefaults={handleResetToDefaults}
            onBackToFunnel={() => navigateTo('funnel')}
          />
        ) : step === 'landing' ? (
          <LandingView
            landing={config.landing}
            moduleCount={config.modules.length}
            hasFinishedVideo={hasFinishedOpeningVideo}
            hasCompletedFunnel={hasCompletedFunnel}
            onVideoEnded={() => setHasFinishedOpeningVideo(true)}
            onStart={handleStartModules}
            onJumpToFinal={() => {
              setStep('complete');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : step === 'module' && activeModule ? (
          <ModuleView
            key={activeModule.id}
            module={activeModule}
            moduleIndex={currentModuleIndex}
            totalModules={config.modules.length}
            isCompleted={isActiveModuleCompleted}
            onVideoEnded={() => handleMarkModuleCompleted(activeModule.id)}
            onContinue={handleContinueModule}
            onPrevious={currentModuleIndex > 0 ? handlePreviousModule : undefined}
          />
        ) : (
          <FinalCompletionView
            finalScreen={config.finalScreen}
            totalModules={config.modules.length}
            onRestart={handleRestartFunnel}
          />
        )}
      </main>

      <footer className="relative z-10 border-t border-white/10 bg-black/30">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5 text-xs text-rose-200/45 sm:px-6">
          <button
            type="button"
            onClick={() => navigateTo(route === 'admin' ? 'funnel' : 'admin')}
            aria-label={route === 'admin' ? 'Return to funnel' : 'Open admin passcode'}
            title={route === 'admin' ? 'Return to funnel' : 'Admin'}
            className="group flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-rose-300/35 bg-black/60 shadow-[0_0_16px_rgba(244,63,94,0.22)] transition hover:scale-105 hover:border-rose-300/70 focus:outline-none"
          >
            {config.brand.logoUrl?.trim() ? (
              <img
                src={config.brand.logoUrl}
                alt={config.brand.name || 'Profile'}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-[11px] font-bold text-white">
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
