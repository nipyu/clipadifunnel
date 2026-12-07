import { useRef } from 'react';
import { ArrowLeft, ArrowRight, Lock, RotateCcw } from 'lucide-react';
import type { FunnelModule } from '../types/funnel';
import { VideoPlayer } from './VideoPlayer';

interface ModuleViewProps {
  module: FunnelModule;
  moduleIndex: number;
  totalModules: number;
  isCompleted: boolean;
  onVideoEnded: () => void;
  onContinue: () => void;
  onPrevious?: () => void;
}

export function ModuleView({
  module,
  moduleIndex,
  totalModules,
  isCompleted,
  onVideoEnded,
  onContinue,
  onPrevious,
}: ModuleViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isLastModule = moduleIndex === totalModules - 1;

  const handleReplay = () => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = 0;
    void el.play().catch(() => {
      // Autoplay might be blocked if triggered without gesture; user still has controls
    });
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-7 sm:px-6 sm:py-10">
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="inline-flex items-center rounded-full border border-rose-300/25 bg-rose-500/10 px-3.5 py-1 text-xs font-semibold text-rose-200">
          Module {moduleIndex + 1} of {totalModules}
        </span>

        {onPrevious && moduleIndex > 0 && (
          <button
            type="button"
            onClick={onPrevious}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-200/70 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Previous module
          </button>
        )}
      </div>

      {/* 1. 16:9 Video Player */}
      <VideoPlayer
        src={module.videoUrl}
        title={module.title}
        isCompleted={isCompleted}
        onEnded={onVideoEnded}
        videoRef={videoRef}
      />

      {/* 2. Below the video: Heading & Paragraph text section */}
      <article className="mt-7 rounded-2xl border border-white/10 bg-[#120407]/90 p-5 shadow-lg backdrop-blur-sm sm:mt-8 sm:p-7">
        <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
          {module.title}
        </h2>

        <div className="mt-4 space-y-4 text-sm leading-relaxed text-rose-50/75 sm:text-base">
          {module.paragraphs.length > 0 ? (
            module.paragraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))
          ) : (
            <p className="italic text-rose-200/40">No description added for this module yet.</p>
          )}
        </div>

        {module.notes?.trim() && (
          <div className="mt-5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-xs leading-relaxed text-rose-100/85 sm:text-sm">
            {module.notes}
          </div>
        )}
      </article>

      {/* 3. Completion & Replay Controls */}
      <div className="mt-6 flex flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          {isCompleted ? (
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 sm:w-auto"
            >
              <RotateCcw className="h-4 w-4" />
              Replay Video
            </button>
          ) : (
            <p className="text-center text-xs text-rose-200/60 sm:text-left">
              Watch the full module video to unlock Continue.
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={!isCompleted}
          onClick={onContinue}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-extrabold transition-all sm:w-auto sm:min-w-[210px] ${
            isCompleted
              ? 'cursor-pointer bg-gradient-to-b from-white via-rose-50 to-rose-200 text-neutral-950 shadow-[0_0_28px_rgba(255,205,210,0.38)] hover:brightness-105 active:scale-[0.99]'
              : 'cursor-not-allowed border border-rose-300/20 bg-white/10 text-rose-100/45'
          }`}
        >
          {!isCompleted ? (
            <>
              <Lock className="h-4 w-4" />
              Continue
            </>
          ) : (
            <>
              {isLastModule ? 'Continue to Next Steps' : 'Continue'}
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </section>
  );
}
