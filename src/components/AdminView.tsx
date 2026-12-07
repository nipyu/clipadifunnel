import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CloudUpload,
  Code2,
  Eye,
  Image as ImageIcon,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  Trash2,
  Video,
} from 'lucide-react';
import type {
  FunnelConfig,
  FunnelModule,
  ModuleMediaType,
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
import { validateImageUrl, validateVideoUrl } from '../utils/videoUrl';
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

type AdminTab = 'modules' | 'landing' | 'final' | 'sync';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-white/15 bg-black/45 px-3.5 py-2.5 text-sm text-white placeholder:text-rose-200/35 focus:border-rose-400/70 focus:outline-none';

function MediaUrlField({
  kind = 'video',
  label,
  value,
  onChange,
  placeholder,
}: {
  kind?: ModuleMediaType;
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
}) {
  const [showPreview, setShowPreview] = useState(false);
  const validation = kind === 'image' ? validateImageUrl(value) : validateVideoUrl(value);

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
          {label}
        </label>
        {value.trim() && validation.isValid && (
          <button
            type="button"
            onClick={() => setShowPreview((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-medium text-rose-200/80 hover:text-white"
          >
            <Eye className="h-3.5 w-3.5" />
            {showPreview
              ? 'Hide preview'
              : kind === 'image'
                ? 'Preview Image / GIF'
                : 'Preview 9:16'}
          </button>
        )}
      </div>

      <input
        type="url"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={
          placeholder ??
          (kind === 'image'
            ? 'https://pub-your-r2-id.r2.dev/clipadi/guide.gif'
            : 'https://pub-your-r2-id.r2.dev/clipadi/video.mp4')
        }
        className={INPUT_CLASS}
      />

      {validation.level !== 'ok' && validation.message && (
        <div
          className={`mt-2 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
            validation.level === 'error'
              ? 'border-rose-400/35 bg-rose-500/15 text-rose-200'
              : 'border-amber-400/30 bg-amber-500/10 text-amber-200'
          }`}
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{validation.message}</span>
        </div>
      )}

      {showPreview && validation.isValid && (
        kind === 'image' ? (
          <div className="mx-auto mt-3 max-w-[280px] overflow-hidden rounded-xl border border-rose-400/40 bg-black">
            <img
              src={value}
              alt="Module media preview"
              className="block max-h-[420px] w-full object-contain"
            />
          </div>
        ) : (
          <div className="mx-auto mt-3 aspect-[9/16] max-w-[280px] overflow-hidden rounded-xl border border-rose-400/40 bg-black">
            <video
              src={value}
              controls
              playsInline
              preload="metadata"
              className="h-full w-full object-contain"
            />
          </div>
        )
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
  const [activeTab, setActiveTab] = useState<AdminTab>('modules');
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
    const activePasscode = getSessionAdminPasscode(config);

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

  const addModule = () => {
    updateDraft((prev) => {
      const nextNum = prev.modules.length + 1;
      const newModule: FunnelModule = {
        id: `module-${Date.now()}`,
        title: `Module ${nextNum}: New Lesson Title`,
        mediaType: 'video',
        videoUrl: `https://pub-your-r2-id.r2.dev/clipadi/module-${String(nextNum).padStart(2, '0')}.mp4`,
        imageUrl: '',
        imageAlt: '',
        paragraphs: [
          'Add your main explanation or key action steps for this module here.',
        ],
        notes: '',
      };
      return { ...prev, modules: [...prev.modules, newModule] };
    });
  };

  const updateModule = (index: number, patch: Partial<FunnelModule>) => {
    updateDraft((prev) => ({
      ...prev,
      modules: prev.modules.map((mod, idx) =>
        idx === index ? { ...mod, ...patch } : mod
      ),
    }));
  };

  const removeModule = (index: number) => {
    updateDraft((prev) => ({
      ...prev,
      modules: prev.modules.filter((_, idx) => idx !== index),
    }));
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
        <div className="rounded-2xl border border-rose-400/25 bg-[#120407]/90 p-6 shadow-[0_0_60px_-20px_rgba(244,63,94,0.35)] backdrop-blur-sm sm:p-8">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-rose-300/25 bg-rose-500/15 text-rose-200">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-center text-xl font-bold text-white">
            Admin Access
          </h1>
          <p className="mt-1.5 text-center text-xs leading-relaxed text-rose-100/65">
            Enter your admin passcode to edit modules, video URLs, and final redirect buttons.
          </p>

          <form onSubmit={(e) => void handleUnlock(e)} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-passcode"
                className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75"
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
              <p className="text-xs font-medium text-rose-300">{passcodeError}</p>
            )}

            <button
              type="submit"
              disabled={isVerifying}
              className="w-full rounded-full bg-gradient-to-b from-white to-rose-200 px-4 py-2.5 text-sm font-bold text-neutral-950 shadow-[0_0_25px_rgba(255,205,210,0.3)] transition hover:brightness-105 disabled:opacity-60"
            >
              {isVerifying ? 'Verifying...' : 'Unlock Admin'}
            </button>
          </form>

          <div className="mt-5 border-t border-white/10 pt-4 text-center">
            <button
              type="button"
              onClick={onBackToFunnel}
              className="text-xs font-medium text-rose-200/65 hover:text-white"
            >
              Return to onboarding funnel
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-7 sm:px-6 sm:py-10">
      {/* Top Toolbar */}
      <div className="rounded-2xl border border-white/15 bg-[#120407]/90 p-5 shadow-lg backdrop-blur-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white">
                Funnel Admin
              </h1>
              {globalSyncStatus === 'kv_ready' && (
                <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                  Global KV active
                </span>
              )}
              {globalSyncStatus === 'kv_unbound' && (
                <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                  Bind FUNNEL_KV in Cloudflare
                </span>
              )}
              {isDirty && (
                <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                  Unsaved edits
                </span>
              )}
              {!isDirty && hasLocalOverride && (
                <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-rose-100/80">
                  Local browser preview
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-rose-100/65">
              Click <strong>Save Globally</strong> to publish changes to Cloudflare KV for every user, or use <strong>Landing &amp; Brand</strong> to swap the opening video.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleSaveGlobally()}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-white to-rose-200 px-4 py-2 text-xs font-bold text-neutral-950 transition hover:brightness-105 disabled:opacity-60"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              {isSaving ? 'Saving...' : 'Save Globally'}
            </button>

            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
            >
              <Code2 className="h-3.5 w-3.5" />
              Export Config
            </button>

            <button
              type="button"
              onClick={handleLock}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-rose-100/80 transition hover:bg-white/10 hover:text-white"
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
                ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                : statusMessage.type === 'warning'
                  ? 'border-amber-400/30 bg-amber-500/15 text-amber-200'
                  : 'border-rose-400/35 bg-rose-500/15 text-rose-200'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Section Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
          {(
            [
              { id: 'modules', label: `Modules (${draft.modules.length})` },
              { id: 'landing', label: 'Landing & Brand' },
              {
                id: 'final',
                label: `Final Screen (${draft.finalScreen.redirectButtons.length})`,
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
                  ? 'bg-gradient-to-b from-white to-rose-200 text-neutral-950'
                  : 'border border-white/15 bg-white/5 text-rose-100/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content: Modules */}
      {activeTab === 'modules' && (
        <div className="mt-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Onboarding Modules</h2>
            <button
              type="button"
              onClick={addModule}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-white to-rose-200 px-4 py-2 text-xs font-bold text-neutral-950 transition hover:brightness-105"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Module
            </button>
          </div>

          {draft.modules.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/20 bg-white/5 p-8 text-center">
              <p className="text-sm font-medium text-white">No modules yet.</p>
              <p className="mt-1 text-xs text-rose-100/60">
                Click &ldquo;Add Module&rdquo; above to create your first onboarding step.
              </p>
            </div>
          ) : (
            draft.modules.map((mod, index) => (
              <div
                key={mod.id}
                className="rounded-2xl border border-white/15 bg-[#120407]/90 p-5 shadow-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
                  <span className="inline-flex items-center rounded-full border border-rose-300/25 bg-rose-500/15 px-3 py-0.5 text-xs font-semibold text-rose-200">
                    Module {index + 1}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() =>
                        updateDraft((prev) => ({
                          ...prev,
                          modules: moveItem(prev.modules, index, -1),
                        }))
                      }
                      className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-rose-100 transition hover:bg-white/10 disabled:opacity-35"
                      aria-label={`Move module ${index + 1} up`}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === draft.modules.length - 1}
                      onClick={() =>
                        updateDraft((prev) => ({
                          ...prev,
                          modules: moveItem(prev.modules, index, 1),
                        }))
                      }
                      className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-rose-100 transition hover:bg-white/10 disabled:opacity-35"
                      aria-label={`Move module ${index + 1} down`}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeModule(index)}
                      className="rounded-lg border border-rose-400/30 bg-rose-500/10 p-1.5 text-rose-300 transition hover:bg-rose-500/20"
                      aria-label={`Delete module ${index + 1}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
                      Module Heading
                    </label>
                    <input
                      type="text"
                      value={mod.title}
                      onChange={(e) => updateModule(index, { title: e.target.value })}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
                      Module Media Format
                    </label>
                    <div className="mt-1.5 inline-flex rounded-full border border-white/15 bg-black/50 p-1">
                      <button
                        type="button"
                        onClick={() => updateModule(index, { mediaType: 'video' })}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          (mod.mediaType ?? 'video') === 'video'
                            ? 'bg-gradient-to-b from-white to-rose-200 text-neutral-950'
                            : 'text-rose-100/70 hover:text-white'
                        }`}
                      >
                        <Video className="h-3.5 w-3.5" />
                        9:16 Video
                      </button>
                      <button
                        type="button"
                        onClick={() => updateModule(index, { mediaType: 'image' })}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          mod.mediaType === 'image'
                            ? 'bg-gradient-to-b from-white to-rose-200 text-neutral-950'
                            : 'text-rose-100/70 hover:text-white'
                        }`}
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                        Image / GIF Card
                      </button>
                    </div>
                  </div>

                  {mod.mediaType === 'image' ? (
                    <div className="space-y-4">
                      <MediaUrlField
                        kind="image"
                        label="Image or GIF URL (HTTPS .png / .jpg / .webp / .gif)"
                        value={mod.imageUrl ?? ''}
                        onChange={(imageUrl) => updateModule(index, { imageUrl })}
                      />
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
                          Image Card Caption / Alt Text (optional)
                        </label>
                        <input
                          type="text"
                          value={mod.imageAlt ?? ''}
                          onChange={(e) =>
                            updateModule(index, { imageAlt: e.target.value })
                          }
                          placeholder="e.g. Example campaign brief checklist"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>
                  ) : (
                    <MediaUrlField
                      kind="video"
                      label="9:16 Video URL (HTTPS MP4)"
                      value={mod.videoUrl}
                      onChange={(videoUrl) => updateModule(index, { videoUrl })}
                    />
                  )}

                  <div>
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
                        Paragraph Sections ({mod.paragraphs.length})
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          updateModule(index, {
                            paragraphs: [...mod.paragraphs, ''],
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-200 hover:text-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Paragraph
                      </button>
                    </div>

                    <div className="mt-2 space-y-2.5">
                      {mod.paragraphs.map((para, pIdx) => (
                        <RichParagraphEditor
                          key={pIdx}
                          index={pIdx}
                          value={para}
                          canRemove={mod.paragraphs.length > 1}
                          onChange={(nextPara) => {
                            const nextParagraphs = mod.paragraphs.map((item, idx) =>
                              idx === pIdx ? nextPara : item
                            );
                            updateModule(index, { paragraphs: nextParagraphs });
                          }}
                          onRemove={() =>
                            updateModule(index, {
                              paragraphs: mod.paragraphs.filter(
                                (_, idx) => idx !== pIdx
                              ),
                            })
                          }
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
                      Optional Callout / Note
                    </label>
                    <input
                      type="text"
                      value={mod.notes ?? ''}
                      onChange={(e) => updateModule(index, { notes: e.target.value })}
                      placeholder="Optional tip or reminder shown under the paragraphs"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab Content: Landing & Brand */}
      {activeTab === 'landing' && (
        <div className="mt-6 space-y-6">
          <div className="space-y-4 rounded-2xl border border-white/15 bg-[#120407]/90 p-5 shadow-md">
            <h2 className="text-sm font-semibold text-white">Brand Identity</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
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
                <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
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
              <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
                Custom Logo URL (optional)
              </label>
              <input
                type="url"
                value={draft.brand.logoUrl ?? ''}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    brand: { ...prev.brand, logoUrl: e.target.value },
                  }))
                }
                placeholder="Leave blank to use the built-in Clipadi icon"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-white/15 bg-[#120407]/90 p-5 shadow-md">
            <h2 className="text-sm font-semibold text-white">
              Landing Page & Opening Video Gate
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
                  Eyebrow Badge
                </label>
                <input
                  type="text"
                  value={draft.landing.eyebrow}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      landing: { ...prev.landing, eyebrow: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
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
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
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
              <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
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

            <MediaUrlField
              kind="video"
              label="Opening 9:16 Video URL (HTTPS MP4)"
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

      {/* Tab Content: Final Screen & Redirects */}
      {activeTab === 'final' && (
        <div className="mt-6 space-y-6">
          <div className="space-y-4 rounded-2xl border border-white/15 bg-[#120407]/90 p-5 shadow-md">
            <h2 className="text-sm font-semibold text-white">
              Final Completion Message
            </h2>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
                Eyebrow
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
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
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
              <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
                Summary Copy
              </label>
              <textarea
                rows={3}
                value={draft.finalScreen.summary}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    finalScreen: { ...prev.finalScreen, summary: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-white/15 bg-[#120407]/90 p-5 shadow-md">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Redirect Buttons</h2>
              <button
                type="button"
                onClick={addRedirectButton}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-white to-rose-200 px-3.5 py-1.5 text-xs font-bold text-neutral-950 transition hover:brightness-105"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Button
              </button>
            </div>

            <div className="space-y-4">
              {draft.finalScreen.redirectButtons.map((btn, index) => (
                <div
                  key={btn.id}
                  className="space-y-3 rounded-xl border border-white/10 bg-black/35 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-rose-200/80">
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
                        className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-rose-100 hover:bg-white/10 disabled:opacity-35"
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
                        className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-rose-100 hover:bg-white/10 disabled:opacity-35"
                        aria-label={`Move button ${index + 1} down`}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRedirectButton(index)}
                        className="rounded-lg border border-rose-400/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                        aria-label={`Remove button ${index + 1}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wide text-rose-200/60">
                        Label
                      </label>
                      <input
                        type="text"
                        value={btn.label}
                        onChange={(e) =>
                          updateRedirectButton(index, { label: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-sm text-white focus:border-rose-400/70 focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold uppercase tracking-wide text-rose-200/60">
                        Destination URL
                      </label>
                      <input
                        type="url"
                        value={btn.url}
                        onChange={(e) =>
                          updateRedirectButton(index, { url: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-sm text-white focus:border-rose-400/70 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-rose-200/60">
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
                                ? 'bg-gradient-to-b from-white to-rose-200 text-neutral-950'
                                : 'border border-white/15 bg-white/5 text-rose-100/70 hover:bg-white/10'
                            }`}
                          >
                            {variant}
                          </button>
                        )
                      )}
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-rose-100/80">
                      <input
                        type="checkbox"
                        checked={btn.openInNewTab}
                        onChange={(e) =>
                          updateRedirectButton(index, { openInNewTab: e.target.checked })
                        }
                        className="h-4 w-4 rounded border-white/25 bg-black/50 accent-rose-400"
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
          <div className="space-y-4 rounded-2xl border border-white/15 bg-[#120407]/90 p-5 shadow-md">
            <h2 className="text-sm font-semibold text-white">
              Global Cloudflare KV Sync &amp; Security
            </h2>
            <p className="text-xs leading-relaxed text-rose-100/65">
              By default, <strong>Save Globally</strong> uses the built-in Cloudflare Worker endpoint (
              <code className="rounded bg-white/10 px-1 py-0.5 text-rose-200">/api/funnel-config</code>
              ) backed by the <code className="rounded bg-white/10 px-1 py-0.5 text-rose-200">FUNNEL_KV</code> namespace binding. Set{' '}
              <code className="rounded bg-white/10 px-1 py-0.5 text-rose-200">ADMIN_PASSCODE</code> in Cloudflare Worker Variables/Secrets to override the passcode server-side.
            </p>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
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
              <label className="block text-xs font-semibold uppercase tracking-wide text-rose-200/75">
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

            <div className="border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25"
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
