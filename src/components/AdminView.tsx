import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CloudUpload,
  Code2,
  Eye,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {
  FunnelConfig,
  RedirectButton,
  RedirectVariant,
} from '../types/funnel';
import {
  cloneConfig,
  getEffectiveApiEndpoint,
  getSessionAdminPasscode,
  isAdminUnlockedInSession,
  pushRemoteConfig,
  setAdminSessionUnlocked,
  verifyAdminPasscode,
} from '../utils/configPersistence';
import { validateVideoUrl } from '../utils/videoUrl';
import { AnalyticsPanel } from './AnalyticsPanel';
import { ConfigExportModal } from './ConfigExportModal';
import { RichParagraphEditor } from './RichParagraphEditor';

interface AdminViewProps {
  config: FunnelConfig;
  hasLocalOverride: boolean;
  globalSyncStatus: 'checking' | 'kv_ready' | 'kv_unbound' | 'local_only';
  onSaveConfig: (nextConfig: FunnelConfig, savedGlobally?: boolean) => void;
  onResetToDefaults: () => FunnelConfig;
  onBackToFunnel: () => void;
}

type AdminTab = 'analytics' | 'landing' | 'next' | 'sync';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none';

function VideoUrlField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
}) {
  const [showPreview, setShowPreview] = useState(false);
  const validation = validateVideoUrl(value);

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
          {label}
        </label>
        {value.trim() && validation.isValid && (
          <button
            type="button"
            onClick={() => setShowPreview((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <Eye className="h-3.5 w-3.5" />
            {showPreview ? 'Hide preview' : 'Preview 9:16'}
          </button>
        )}
      </div>

      <input
        type="url"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="https://pub-your-r2-id.r2.dev/clipadi/video.mp4"
        className={INPUT_CLASS}
      />

      {validation.level !== 'ok' && validation.message && (
        <div
          className={`mt-2 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
            validation.level === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-amber-200 bg-amber-50 text-amber-800'
          }`}
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{validation.message}</span>
        </div>
      )}

      {showPreview && validation.isValid && (
        <div className="mx-auto mt-3 aspect-[9/16] max-w-[280px] overflow-hidden rounded-xl border border-slate-200 bg-black">
          <video
            src={value}
            controls
            playsInline
            preload="metadata"
            className="h-full w-full object-contain"
          />
        </div>
      )}
    </div>
  );
}

function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const copy = [...items];
  const [moved] = copy.splice(index, 1);
  copy.splice(target, 0, moved);
  return copy;
}

export function AdminView({
  config,
  hasLocalOverride,
  globalSyncStatus,
  onSaveConfig,
  onResetToDefaults,
  onBackToFunnel,
}: AdminViewProps) {
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => isAdminUnlockedInSession());
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeError, setPasscodeError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  const [draft, setDraft] = useState<FunnelConfig>(() => cloneConfig(config));
  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [isDirty, setIsDirty] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'warning' | 'error';
    text: string;
  } | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isDirty) {
      setDraft(cloneConfig(config));
    }
  }, [config, isDirty]);

  const effectiveApiEndpoint = getEffectiveApiEndpoint(draft);
  const activePasscode = getSessionAdminPasscode(config);

  const updateDraft = (updater: (prev: FunnelConfig) => FunnelConfig) => {
    setDraft((prev) => updater(prev));
    setIsDirty(true);
    setStatusMessage(null);
  };

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    setIsVerifying(true);
    setPasscodeError('');
    try {
      const result = await verifyAdminPasscode(passcodeInput, draft);
      if (result.ok) {
        setAdminSessionUnlocked(true, passcodeInput.trim());
        setIsUnlocked(true);
        setPasscodeInput('');
      } else {
        setPasscodeError(result.error || 'Incorrect passcode.');
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleLock = () => {
    setAdminSessionUnlocked(false);
    setIsUnlocked(false);
  };

  const handleSaveGlobally = async () => {
    setIsSaving(true);
    setStatusMessage(null);

    try {
      const result = await pushRemoteConfig(
        effectiveApiEndpoint,
        draft,
        activePasscode
      );
      if (result.savedGlobally && draft.admin.defaultPasscode.trim()) {
        setAdminSessionUnlocked(true, draft.admin.defaultPasscode.trim());
      }
      onSaveConfig(draft, result.savedGlobally);
      setIsDirty(false);
      setStatusMessage({
        type: result.savedGlobally ? 'success' : 'warning',
        text: result.message,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save globally.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    const reset = onResetToDefaults();
    setDraft(cloneConfig(reset));
    setIsDirty(false);
    setStatusMessage({
      type: 'success',
      text: 'Restored defaults from src/config/funnelConfig.ts.',
    });
  };

  const addRedirectButton = () => {
    updateDraft((prev) => {
      const nextBtn: RedirectButton = {
        id: `btn-${Date.now()}`,
        label: 'New Link',
        url: 'https://clipadi.com',
        variant: 'outline',
        openInNewTab: true,
      };
      return {
        ...prev,
        finalScreen: {
          ...prev.finalScreen,
          redirectButtons: [...prev.finalScreen.redirectButtons, nextBtn],
        },
      };
    });
  };

  const updateRedirectButton = (index: number, patch: Partial<RedirectButton>) => {
    updateDraft((prev) => ({
      ...prev,
      finalScreen: {
        ...prev.finalScreen,
        redirectButtons: prev.finalScreen.redirectButtons.map((btn, idx) =>
          idx === index ? { ...btn, ...patch } : btn
        ),
      },
    }));
  };

  const removeRedirectButton = (index: number) => {
    updateDraft((prev) => ({
      ...prev,
      finalScreen: {
        ...prev.finalScreen,
        redirectButtons: prev.finalScreen.redirectButtons.filter(
          (_, idx) => idx !== index
        ),
      },
    }));
  };

  if (!isUnlocked) {
    return (
      <section className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-700">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-center text-xl font-bold text-slate-900">
            Admin Access
          </h1>
          <p className="mt-1.5 text-center text-xs leading-relaxed text-slate-500">
            Enter your admin passcode to view analytics and edit landing page content.
          </p>

          <form onSubmit={(e) => void handleUnlock(e)} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-passcode"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Passcode
              </label>
              <input
                id="admin-passcode"
                type="password"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Enter passcode"
                autoFocus
                className={INPUT_CLASS}
              />
            </div>

            {passcodeError && (
              <p className="text-xs font-medium text-rose-600">{passcodeError}</p>
            )}

            <button
              type="submit"
              disabled={isVerifying}
              className="w-full rounded-full bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {isVerifying ? 'Verifying...' : 'Unlock Admin'}
            </button>
          </form>

          <div className="mt-5 border-t border-slate-100 pt-4 text-center">
            <button
              type="button"
              onClick={onBackToFunnel}
              className="text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              Return to funnel
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-7 sm:px-6 sm:py-10">
      {/* Top Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Landing Page Admin
              </h1>
              {globalSyncStatus === 'kv_ready' && (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  Global KV active
                </span>
              )}
              {globalSyncStatus === 'kv_unbound' && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                  Bind FUNNEL_KV in Cloudflare
                </span>
              )}
              {isDirty && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                  Unsaved edits
                </span>
              )}
              {!isDirty && hasLocalOverride && (
                <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                  Local browser preview
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Monitor visitor &amp; click analytics or customize your landing page text, 9:16 video, and action links. Click <strong>Save Globally</strong> to publish to everyone.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleSaveGlobally()}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              {isSaving ? 'Saving...' : 'Save Globally'}
            </button>

            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Code2 className="h-3.5 w-3.5" />
              Export Config
            </button>

            <button
              type="button"
              onClick={handleLock}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              title="Lock Admin"
            >
              <LogOut className="h-3.5 w-3.5" />
              Lock
            </button>
          </div>
        </div>

        {statusMessage && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
              statusMessage.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : statusMessage.type === 'warning'
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Section Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {(
            [
              { id: 'analytics', label: 'Analytics' },
              { id: 'landing', label: 'Landing & Video' },
              {
                id: 'next',
                label: `What's Next & Links (${draft.finalScreen.redirectButtons.length})`,
              },
              { id: 'sync', label: 'Sync & Passcode' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content: Analytics */}
      {activeTab === 'analytics' && (
        <AnalyticsPanel
          passcode={activePasscode}
          redirectButtons={draft.finalScreen.redirectButtons}
        />
      )}

      {/* Tab Content: Landing & Video */}
      {activeTab === 'landing' && (
        <div className="mt-6 space-y-6">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900">
              Brand Header &amp; Profile Icon
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Brand Name
                </label>
                <input
                  type="text"
                  value={draft.brand.name}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      brand: { ...prev.brand, name: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Tagline
                </label>
                <input
                  type="text"
                  value={draft.brand.tagline}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      brand: { ...prev.brand, tagline: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Logo / Profile Image URL
              </label>
              <input
                type="text"
                value={draft.brand.logoUrl ?? ''}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    brand: { ...prev.brand, logoUrl: e.target.value },
                  }))
                }
                placeholder="/logo.jpg or https://..."
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900">
              Hero Text, 9:16 Video &amp; Start Button
            </h2>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Headline
              </label>
              <input
                type="text"
                value={draft.landing.headline}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    landing: { ...prev.landing, headline: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Subtext
              </label>
              <textarea
                rows={3}
                value={draft.landing.subtext}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    landing: { ...prev.landing, subtext: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Start Button Label
                </label>
                <input
                  type="text"
                  value={draft.landing.startButtonLabel}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      landing: { ...prev.landing, startButtonLabel: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Social Proof Caption
                </label>
                <input
                  type="text"
                  value={draft.landing.socialProofText}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      landing: { ...prev.landing, socialProofText: e.target.value },
                    }))
                  }
                  placeholder="Clipper onboarding • 1 quick video"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Start / Watch Tutorials Button URL (optional)
              </label>
              <input
                type="url"
                value={draft.landing.startButtonUrl ?? ''}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    landing: { ...prev.landing, startButtonUrl: e.target.value },
                  }))
                }
                placeholder="https://clipadi.com/signup?ref=J6PB8PKW&role=CLIPPER"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Text Above What&apos;s Next (Italics)
              </label>
              <input
                type="text"
                value={draft.landing.startButtonSubtext ?? ''}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    landing: { ...prev.landing, startButtonSubtext: e.target.value },
                  }))
                }
                placeholder="It takes only 15-20 minutes of your life to unlock new money skill."
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                What&apos;s Next Heading
              </label>
              <input
                type="text"
                value={draft.landing.whatsNextHeading ?? ''}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    landing: { ...prev.landing, whatsNextHeading: e.target.value },
                  }))
                }
                placeholder="What's next ?"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                What&apos;s Next Subtext
              </label>
              <input
                type="text"
                value={draft.landing.whatsNextSubtext ?? ''}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    landing: { ...prev.landing, whatsNextSubtext: e.target.value },
                  }))
                }
                placeholder="Everything is free — you don't need to pay at any stage of making money here."
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                3 Step Cards (one per card)
              </label>
              <div className="mt-1.5 grid gap-2.5 sm:grid-cols-3">
                {[0, 1, 2].map((stepIdx) => (
                  <input
                    key={stepIdx}
                    type="text"
                    value={draft.landing.whatsNextSteps?.[stepIdx] ?? ''}
                    onChange={(e) => {
                      const current = draft.landing.whatsNextSteps ?? [
                        'Click below button',
                        'Create account in the platform',
                        'Go to Tutorials tab',
                      ];
                      const nextSteps = [0, 1, 2].map((i) =>
                        i === stepIdx ? e.target.value : (current[i] ?? '')
                      );
                      updateDraft((prev) => ({
                        ...prev,
                        landing: { ...prev.landing, whatsNextSteps: nextSteps },
                      }));
                    }}
                    placeholder={`Step ${stepIdx + 1}`}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Tutorial Screenshot Image URL (below button)
              </label>
              <input
                type="text"
                value={draft.landing.tutorialGuideImageUrl ?? ''}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    landing: {
                      ...prev.landing,
                      tutorialGuideImageUrl: e.target.value,
                    },
                  }))
                }
                placeholder="/tutorial-guide.jpg"
                className={INPUT_CLASS}
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={draft.landing.showSocialProof}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    landing: { ...prev.landing, showSocialProof: e.target.checked },
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 accent-slate-900"
              />
              Show avatars &amp; 5-star badge above the video
            </label>

            <VideoUrlField
              label="9:16 Video URL (HTTPS MP4)"
              value={draft.landing.videoUrl}
              onChange={(videoUrl) =>
                updateDraft((prev) => ({
                  ...prev,
                  landing: { ...prev.landing, videoUrl },
                }))
              }
            />
          </div>
        </div>
      )}

      {/* Tab Content: What's Next & Links */}
      {activeTab === 'next' && (
        <div className="mt-6 space-y-6">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900">
              Bottom Links Card Content
            </h2>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Section Label (Eyebrow)
              </label>
              <input
                type="text"
                value={draft.finalScreen.eyebrow}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    finalScreen: { ...prev.finalScreen, eyebrow: e.target.value },
                  }))
                }
                placeholder="What's Next"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Headline
              </label>
              <input
                type="text"
                value={draft.finalScreen.headline}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    finalScreen: { ...prev.finalScreen, headline: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Description (supports bold, italic, links &amp; bullets)
              </label>
              <RichParagraphEditor
                index={0}
                value={draft.finalScreen.summary}
                canRemove={false}
                onChange={(summary) =>
                  updateDraft((prev) => ({
                    ...prev,
                    finalScreen: { ...prev.finalScreen, summary },
                  }))
                }
                onRemove={() => {}}
              />
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Action Button Links
              </h2>
              <button
                type="button"
                onClick={addRedirectButton}
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Button
              </button>
            </div>

            <div className="space-y-4">
              {draft.finalScreen.redirectButtons.map((btn, index) => (
                <div
                  key={btn.id}
                  className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">
                      Button {index + 1}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() =>
                          updateDraft((prev) => ({
                            ...prev,
                            finalScreen: {
                              ...prev.finalScreen,
                              redirectButtons: moveItem(
                                prev.finalScreen.redirectButtons,
                                index,
                                -1
                              ),
                            },
                          }))
                        }
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-35"
                        aria-label={`Move button ${index + 1} up`}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === draft.finalScreen.redirectButtons.length - 1}
                        onClick={() =>
                          updateDraft((prev) => ({
                            ...prev,
                            finalScreen: {
                              ...prev.finalScreen,
                              redirectButtons: moveItem(
                                prev.finalScreen.redirectButtons,
                                index,
                                1
                              ),
                            },
                          }))
                        }
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-35"
                        aria-label={`Move button ${index + 1} down`}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRedirectButton(index)}
                        className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                        aria-label={`Remove button ${index + 1}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Label
                      </label>
                      <input
                        type="text"
                        value={btn.label}
                        onChange={(e) =>
                          updateRedirectButton(index, { label: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Destination URL
                      </label>
                      <input
                        type="url"
                        value={btn.url}
                        onChange={(e) =>
                          updateRedirectButton(index, { url: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Style:
                      </span>
                      {(['primary', 'secondary', 'outline'] as RedirectVariant[]).map(
                        (variant) => (
                          <button
                            key={variant}
                            type="button"
                            onClick={() => updateRedirectButton(index, { variant })}
                            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                              btn.variant === variant
                                ? 'bg-slate-900 text-white'
                                : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {variant}
                          </button>
                        )
                      )}
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={btn.openInNewTab}
                        onChange={(e) =>
                          updateRedirectButton(index, { openInNewTab: e.target.checked })
                        }
                        className="h-4 w-4 rounded border-slate-300 accent-slate-900"
                      />
                      Open in new tab
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: Sync & Passcode */}
      {activeTab === 'sync' && (
        <div className="mt-6 space-y-6">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900">
              Global Cloudflare KV Sync &amp; Security
            </h2>
            <p className="text-xs leading-relaxed text-slate-600">
              By default, <strong>Save Globally</strong> uses the built-in Cloudflare Worker endpoint (
              <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-800">/api/funnel-config</code>
              ) backed by the <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-800">FUNNEL_KV</code> namespace binding. Set{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-800">ADMIN_PASSCODE</code> in Cloudflare Worker Variables/Secrets to override the passcode server-side.
            </p>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Custom Remote Config API URL (optional)
              </label>
              <input
                type="url"
                value={draft.admin.apiEndpoint ?? ''}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    admin: { ...prev.admin, apiEndpoint: e.target.value },
                  }))
                }
                placeholder="/api/funnel-config (default built-in Worker)"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                {globalSyncStatus === 'kv_ready'
                  ? 'Update Admin Passcode (leave blank to keep current)'
                  : 'Fallback Admin Passcode (used when ADMIN_PASSCODE / VITE_ADMIN_PASSCODE is unset)'}
              </label>
              <input
                type="text"
                value={draft.admin.defaultPasscode}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    admin: { ...prev.admin, defaultPasscode: e.target.value },
                  }))
                }
                placeholder={
                  globalSyncStatus === 'kv_ready'
                    ? 'Leave blank to keep current passcode'
                    : 'clipadi-admin'
                }
                className={INPUT_CLASS}
              />
            </div>

            <div className="border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Local Edits to funnelConfig.ts Defaults
              </button>
            </div>
          </div>
        </div>
      )}

      {showExportModal && (
        <ConfigExportModal
          config={draft}
          onClose={() => setShowExportModal(false)}
        />
      )}
    </section>
  );
}
