import { Fragment, useRef, useState } from 'react';
import {
  ArrowDown,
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
import { trackFunnelEvent } from '../utils/analytics';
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

const DEFAULT_STEPS = [
  'Click below button',
  'Create account in the platform',
  'Go to Tutorials tab',
];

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
  const stepItems =
    landing.whatsNextSteps && landing.whatsNextSteps.length > 0
      ? landing.whatsNextSteps
      : DEFAULT_STEPS;
  const guideImageSrc = landing.tutorialGuideImageUrl?.trim() || '';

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
          onFirstPlay={() => trackFunnelEvent('video_play')}
          onEnded={onVideoEnded}
        />
      </div>

      {/* Text above What's next + 3 Step Cards + Watch Tutorials Now button */}
      <div className="mt-8 flex flex-col items-center">
        {(landing.startButtonSubtext?.trim() || landing.whatsNextSubtext?.trim()) && (
          <div className="max-w-xl text-center text-sm font-medium leading-snug text-rose-100/85 sm:text-base">
            {landing.startButtonSubtext?.trim() && (
              <p className="italic">{landing.startButtonSubtext}</p>
            )}
            {landing.whatsNextSubtext?.trim() && (
              <p className="text-[11px] text-rose-100/65 sm:text-xs">{landing.whatsNextSubtext}</p>
            )}
          </div>
        )}

        {/* Heading: What's next ? */}
        {landing.whatsNextHeading?.trim() && (
          <h2 className="mt-7 text-center text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {landing.whatsNextHeading}
          </h2>
        )}

        {/* 3 Step Cards connected with arrows */}
        <div className="mt-5 flex w-full max-w-3xl flex-col items-center justify-center gap-2.5 sm:flex-row sm:items-stretch sm:gap-3">
          {stepItems.map((stepText, idx) => (
            <Fragment key={`${idx}-${stepText}`}>
              <div className="flex w-full flex-1 items-center gap-3 rounded-2xl border border-rose-400/25 bg-[#120407]/90 px-4 py-4 text-left shadow-[0_0_30px_-14px_rgba(244,63,94,0.35)] sm:flex-col sm:justify-center sm:text-center">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-rose-300/35 bg-rose-500/15 text-xs font-bold text-rose-200">
                  {idx + 1}
                </span>
                <span className="text-sm font-semibold leading-snug text-white">
                  {stepText}
                </span>
              </div>

              {idx < stepItems.length - 1 && (
                <div
                  aria-hidden="true"
                  className="flex shrink-0 items-center justify-center text-rose-300/75"
                >
                  <ArrowDown className="h-4 w-4 sm:hidden" />
                  <ArrowRight className="hidden h-5 w-5 sm:block" />
                </div>
              )}
            </Fragment>
          ))}
        </div>

        {/* Watch Tutorials Now Button */}
        <div className="mt-7 flex w-full flex-col items-center gap-2.5">
          <div className="relative inline-flex w-full max-w-[360px] justify-center sm:w-auto sm:min-w-[260px]">
            <span
              aria-hidden="true"
              className={`cta-glow-aura pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-r from-rose-500 via-white/80 to-rose-400 blur-md transition-opacity duration-500 ${
                hasFinishedVideo ? 'opacity-85' : 'opacity-25'
              }`}
            />

            {(() => {
              const unlockedClasses =
                'relative z-10 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-gradient-to-b from-white via-rose-50 to-rose-200 px-8 py-3.5 text-xs font-extrabold uppercase tracking-wider text-neutral-950 shadow-[0_0_28px_rgba(255,228,230,0.45)] transition-all hover:brightness-105 active:scale-[0.99] sm:w-auto sm:min-w-[260px] sm:text-sm';

              if (!hasFinishedVideo) {
                return (
                  <button
                    type="button"
                    disabled
                    className="relative z-10 inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-full border border-rose-300/25 bg-[#1a070b]/90 px-8 py-3.5 text-xs font-extrabold uppercase tracking-wider text-rose-100/55 backdrop-blur-xs transition-all sm:w-auto sm:min-w-[260px] sm:text-sm"
                  >
                    <Lock className="h-4 w-4" />
                    {buttonLabel}
                  </button>
                );
              }

              if (buttonHref && buttonHref !== '#') {
                return (
                  <a
                    href={buttonHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      trackFunnelEvent('cta_click');
                      scrollToWhatsNext();
                    }}
                    className={unlockedClasses}
                  >
                    <span>{buttonLabel}</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>
                );
              }

              return (
                <button
                  type="button"
                  onClick={() => {
                    trackFunnelEvent('cta_click');
                    handleStartNowClick();
                  }}
                  className={unlockedClasses}
                >
                  <span>{buttonLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              );
            })()}
          </div>

          <p className="text-center text-[11px] text-rose-200/55">
            {hasFinishedVideo
              ? `Video complete — click ${buttonLabel} to open the platform.`
              : `Finish watching the video above to unlock ${buttonLabel} and the links below.`}
          </p>
        </div>

        {/* Tutorial Navigation Screenshot directly below Watch Tutorials Now */}
        {guideImageSrc && (
          <div className="mt-7 w-full max-w-[300px] overflow-hidden rounded-2xl border border-rose-400/40 bg-[#110406] shadow-[0_0_60px_-18px_rgba(244,63,94,0.4)] sm:max-w-[340px]">
            <img
              src={guideImageSrc}
              alt="Open the profile menu and tap Tutorial"
              className="block w-full object-contain"
            />
            <div className="border-t border-white/10 bg-[#0d0305] px-4 py-2.5 text-center text-xs font-medium text-rose-100/75">
              Open the menu and tap <span className="font-semibold text-white">Tutorial</span>
            </div>
          </div>
        )}
      </div>

      {/* Community & Additional Links Card */}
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
                  onClick={() =>
                    trackFunnelEvent('link_click', {
                      buttonId: button.id,
                      buttonLabel: button.label,
                    })
                  }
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
