import { ArrowRight, Lock, Star } from 'lucide-react';
import type { LandingConfig } from '../types/funnel';
import { VideoPlayer } from './VideoPlayer';

interface LandingViewProps {
  landing: LandingConfig;
  moduleCount: number;
  hasFinishedVideo: boolean;
  hasCompletedFunnel?: boolean;
  onVideoEnded: () => void;
  onStart: () => void;
  onJumpToFinal?: () => void;
}

const CREATOR_BADGES = [
  { initials: 'AK', gradient: 'from-rose-300 to-red-500' },
  { initials: 'JM', gradient: 'from-amber-200 to-rose-400' },
  { initials: 'SR', gradient: 'from-neutral-200 to-rose-300' },
  { initials: 'DL', gradient: 'from-rose-200 to-red-600' },
];

export function LandingView({
  landing,
  moduleCount,
  hasFinishedVideo,
  hasCompletedFunnel = false,
  onVideoEnded,
  onStart,
  onJumpToFinal,
}: LandingViewProps) {
  const canStart = hasFinishedVideo && moduleCount > 0;

  return (
    <section className="mx-auto max-w-4xl px-4 pb-14 pt-8 sm:px-6 sm:pb-20 sm:pt-12">
      <div className="text-center">
        <h1 className="mx-auto max-w-3xl text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl">
          {landing.headline}
        </h1>

        {landing.subtext && (
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-rose-100/75 sm:text-base">
            {landing.subtext}
          </p>
        )}

        {/* Centered Social Proof Row */}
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
                <Star key={idx} className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
              ))}
            </div>
            <p className="mt-0.5 text-[11px] font-medium text-rose-100/75">
              {moduleCount} {moduleCount === 1 ? 'module' : 'modules'} inside
            </p>
          </div>
        </div>
      </div>

      {/* 9:16 Video Frame */}
      <div className="mt-8 sm:mt-10">
        <VideoPlayer
          src={landing.videoUrl}
          title={landing.headline || 'Opening Video'}
          isCompleted={hasFinishedVideo}
          onEnded={onVideoEnded}
        />
      </div>

      {/* Strict Completion Gate below video */}
      <div className="mt-6 flex flex-col items-center gap-3">
        <button
          type="button"
          disabled={!canStart}
          onClick={onStart}
          className={`inline-flex w-full max-w-[360px] items-center justify-center gap-2 rounded-full px-8 py-3.5 text-xs font-extrabold uppercase tracking-wider transition-all sm:w-auto sm:min-w-[230px] sm:text-sm ${
            canStart
              ? 'cursor-pointer bg-gradient-to-b from-white via-rose-50 to-rose-200 text-neutral-950 shadow-[0_0_32px_rgba(255,205,210,0.42)] hover:brightness-105 active:scale-[0.99]'
              : 'cursor-not-allowed border border-rose-300/20 bg-white/10 text-rose-100/50 backdrop-blur-xs'
          }`}
        >
          {!hasFinishedVideo ? (
            <>
              <Lock className="h-4 w-4" />
              {landing.startButtonLabel || 'Start Now'}
            </>
          ) : (
            <>
              {landing.startButtonLabel || 'Start Now'}
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>

        <p className="text-center text-xs text-rose-200/60">
          {moduleCount === 0
            ? 'No modules are configured yet.'
            : hasFinishedVideo
              ? `Opening video complete — click ${landing.startButtonLabel || 'Start Now'} to begin.`
              : 'Finish watching the introduction video above to unlock your modules.'}
        </p>

        {hasCompletedFunnel && onJumpToFinal && (
          <button
            type="button"
            onClick={onJumpToFinal}
            className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-rose-300/30 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-100 transition hover:bg-rose-500/25 hover:text-white"
          >
            Already completed onboarding — View Final Links
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </section>
  );
}
