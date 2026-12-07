import { CheckCircle2, ExternalLink, RotateCcw } from 'lucide-react';
import type { FinalScreenConfig, RedirectVariant } from '../types/funnel';
import { sanitizeExternalUrl } from '../utils/videoUrl';

interface FinalCompletionViewProps {
  finalScreen: FinalScreenConfig;
  totalModules: number;
  onRestart: () => void;
}

const VARIANT_CLASSES: Record<RedirectVariant, string> = {
  primary:
    'bg-gradient-to-b from-white via-rose-50 to-rose-200 text-neutral-950 shadow-[0_0_28px_rgba(255,205,210,0.35)] hover:brightness-105',
  secondary:
    'bg-rose-500/15 text-white border border-rose-400/35 hover:bg-rose-500/25',
  outline:
    'bg-white/5 text-rose-50 border border-white/20 hover:bg-white/10',
};

export function FinalCompletionView({
  finalScreen,
  totalModules,
  onRestart,
}: FinalCompletionViewProps) {
  return (
    <section className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-16">
      <div className="rounded-2xl border border-rose-400/30 bg-[#120407]/90 p-6 text-center shadow-[0_0_70px_-20px_rgba(244,63,94,0.4)] backdrop-blur-sm sm:p-10">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-500/15 text-emerald-300">
          <CheckCircle2 className="h-6 w-6" />
        </div>

        {finalScreen.eyebrow && (
          <div className="mt-4 text-xs font-semibold uppercase tracking-wider text-rose-300">
            {finalScreen.eyebrow}
          </div>
        )}

        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          {finalScreen.headline}
        </h1>

        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-rose-100/75 sm:text-base">
          {finalScreen.summary}
        </p>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-rose-300/25 bg-rose-500/10 px-3.5 py-1 text-xs font-medium text-rose-200">
          {totalModules} of {totalModules} modules completed (100%)
        </div>

        <div className="mt-8 space-y-3">
          {finalScreen.redirectButtons.map((button) => {
            const href = sanitizeExternalUrl(button.url);
            return (
              <a
                key={button.id}
                href={href}
                target={button.openInNewTab ? '_blank' : undefined}
                rel={button.openInNewTab ? 'noopener noreferrer' : undefined}
                className={`flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold transition ${
                  VARIANT_CLASSES[button.variant] ?? VARIANT_CLASSES.outline
                }`}
              >
                <span>{button.label}</span>
                {button.openInNewTab && <ExternalLink className="h-4 w-4 opacity-75" />}
              </a>
            );
          })}
        </div>

        <div className="mt-8 border-t border-white/10 pt-5">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-200/65 transition hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart onboarding funnel
          </button>
        </div>
      </div>
    </section>
  );
}
