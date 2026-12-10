import { useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Lock,
  Star,
} from 'lucide-react';
import type {
  FinalScreenConfig,
  LandingConfig,
  RedirectVariant,
} from '../types/funnel';
import { sanitizeExternalUrl } from '../utils/videoUrl';
import { RichTextContent } from './RichTextContent';
import { VideoPlayer } from './VideoPlayer';

interface LandingViewProps {
  landing: LandingConfig;
  finalScreen: FinalScreenConfig;
  hasFinishedVideo: boolean;
  onVideoEnded: () => void;
}

const CREATOR_BADGES = [
  { initials: 'AK', gradient: 'from-rose-300 to-red-500' },
  { initials: 'JM', gradient: 'from-amber-200 to-rose-400' },
  { initials: 'SR', gradient: 'from-neutral-200 to-rose-300' },
  { initials: 'DL', gradient: 'from-rose-200 to-red-600' },
];

const VARIANT_CLASSES: Record<RedirectVariant, string> = {
  primary:
    'bg-gradient-to-b from-white via-rose-50 to-rose-200 text-neutral-950 shadow-[0_0_28px_rgba(255,205,210,0.35)] hover:brightness-105',
  secondary:
    'bg-rose-500/15 text-white border border-rose-400/35 hover:bg-rose-500/25',
  outline: 'bg-white/5 text-rose-50 border border-white/20 hover:bg-white/10',
};

export function LandingView({
  landing,
  finalScreen,
  hasFinishedVideo,
  onVideoEnded,
}: LandingViewProps) {
  const whatsNextRef = useRef<HTMLDivElement | null>(null);
  const [highlightNextCard, setHighlightNextCard] = useState(false);

  const buttonLabel = landing.startButtonLabel || 'Watch Tutorials Now';
  const buttonHref = landing.startButtonUrl?.trim()
    ? sanitizeExternalUrl(landing.startButtonUrl)
    : '';

  const scrollToWhatsNext = () => {
    whatsNextRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightNextCard(true);
    window.setTimeout(() => setHighlightNextCard(false), 1400);
  };

  const handleStartNowClick = () => {
    if (!hasFinishedVideo) return;
    scrollToWhatsNext();
  };

  return (
    <section className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6 sm:pb-24 sm:pt-12">
      {/* Hero Copy */}
      <div className="text-center">
        <h1 className="mx-auto max-w-3xl text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl">
          {landing.headline}
        </h1>

        {landing.subtext && (
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-rose-100/75 sm:text-base">
            {landing.subtext}
          </p>
        )}

        {landing.showSocialProof && (
          <div className="mt-6 flex items-center justify-center gap-3">
            <div className="flex -space-x-2.5">
              {CREATOR_BADGES.map((badge) => (
                <span
                  key={badge.initials}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/90 bg-gradient-to-br ${badge.gradient} text-[11px] font-bold text-neutral-950 shadow-sm`}
                >
                  {badge.initials}
                </span>
              ))}
            </div>
            <div className="text-left">
              <div className="flex items-center gap-0.5 text-rose-400">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star
                    key={idx}
                    className="h-3.5 w-3.5 fill-rose-500 text-rose-500"
                  />
                ))}
              </div>
              {landing.socialProofText && (
                <p className="mt-0.5 text-[11px] font-medium text-rose-100/75">
                  {landing.socialProofText}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Single 9:16 Video Player */}
      <div className="mt-8 sm:mt-10">
        <VideoPlayer
          src={landing.videoUrl}
          title={landing.headline || 'Introduction Video'}
          isCompleted={hasFinishedVideo}
          onEnded={onVideoEnded}
        />
      </div>

      {/* Watch Tutorials Now Completion Gate */}
      <div className="mt-6 flex flex-col items-center gap-2.5">
        {!hasFinishedVideo ? (
          <button
            type="button"
            disabled
            className="inline-flex w-full max-w-[360px] cursor-not-allowed items-center justify-center gap-2 rounded-full border border-rose-300/20 bg-white/10 px-8 py-3.5 text-xs font-extrabold uppercase tracking-wider text-rose-100/50 backdrop-blur-xs transition-all sm:w-auto sm:min-w-[250px] sm:text-sm"
          >
            <Lock className="h-4 w-4" />
            {buttonLabel}
          </button>
        ) : buttonHref && buttonHref !== '#' ? (
          <a
            href={buttonHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={scrollToWhatsNext}
            className="inline-flex w-full max-w-[360px] cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-white via-rose-50 to-rose-200 px-8 py-3.5 text-xs font-extrabold uppercase tracking-wider text-neutral-950 shadow-[0_0_32px_rgba(255,205,210,0.42)] transition-all hover:brightness-105 active:scale-[0.99] sm:w-auto sm:min-w-[250px] sm:text-sm"
          >
            <span>{buttonLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </a>
        ) : (
          <button
            type="button"
            onClick={handleStartNowClick}
            className="inline-flex w-full max-w-[360px] cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-white via-rose-50 to-rose-200 px-8 py-3.5 text-xs font-extrabold uppercase tracking-wider text-neutral-950 shadow-[0_0_32px_rgba(255,205,210,0.42)] transition-all hover:brightness-105 active:scale-[0.99] sm:w-auto sm:min-w-[250px] sm:text-sm"
          >
            <span>{buttonLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        )}

        {landing.startButtonSubtext?.trim() && (
          <p className="max-w-md text-center text-xs font-medium italic text-rose-100/80 sm:text-sm">
            {landing.startButtonSubtext}
          </p>
        )}

        <p className="text-center text-[11px] text-rose-200/55">
          {hasFinishedVideo
            ? `Video complete — click ${buttonLabel} to continue.`
            : `Finish watching the video above to unlock ${buttonLabel} and the links below.`}
        </p>
      </div>

      {/* What's Next Final Card with Links directly below Start Now */}
      <div
        id="whats-next"
        ref={whatsNextRef}
        className="mx-auto mt-10 max-w-xl scroll-mt-8 sm:mt-12"
      >
        <div
          className={`rounded-2xl border p-6 text-center backdrop-blur-sm transition-all duration-500 sm:p-9 ${
            hasFinishedVideo
              ? highlightNextCard
                ? 'border-rose-300/80 bg-[#150509]/95 shadow-[0_0_85px_-12px_rgba(244,63,94,0.65)] ring-2 ring-rose-300/50'
                : 'border-rose-400/35 bg-[#120407]/90 shadow-[0_0_70px_-20px_rgba(244,63,94,0.42)]'
              : 'border-white/10 bg-[#100306]/75'
          }`}
        >
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5">
            {hasFinishedVideo ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            ) : (
              <Lock className="h-5 w-5 text-rose-200/55" />
            )}
          </div>

          {finalScreen.eyebrow && (
            <div className="mt-4 text-xs font-semibold uppercase tracking-wider text-rose-300">
              {finalScreen.eyebrow}
            </div>
          )}

          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {finalScreen.headline}
          </h2>

          {finalScreen.summary?.trim() && (
            <div className="mx-auto mt-3 max-w-lg text-center">
              <RichTextContent
                paragraphs={finalScreen.summary
                  .split(/\n{2,}/)
                  .filter((block) => block.trim().length > 0)}
                emptyMessage=""
              />
            </div>
          )}

          {!hasFinishedVideo && (
            <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-rose-300/20 bg-rose-500/10 px-3.5 py-1 text-xs font-medium text-rose-200/75">
              <Lock className="h-3.5 w-3.5" />
              Watch the video above to unlock these links
            </div>
          )}

          <div className="mt-7 space-y-3">
            {finalScreen.redirectButtons.map((button) => {
              if (!hasFinishedVideo) {
                return (
                  <div
                    key={button.id}
                    aria-disabled="true"
                    className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-6 py-3.5 text-sm font-semibold text-rose-100/35 select-none"
                  >
                    <Lock className="h-4 w-4 opacity-70" />
                    <span>{button.label}</span>
                  </div>
                );
              }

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
                  {button.openInNewTab && (
                    <ExternalLink className="h-4 w-4 opacity-75" />
                  )}
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
