import { useEffect, useRef, useState, type RefObject } from 'react';
import { AlertTriangle, CheckCircle2, Play, RefreshCw, VideoOff } from 'lucide-react';
import { validateVideoUrl } from '../utils/videoUrl';

interface VideoPlayerProps {
  src: string;
  title: string;
  isCompleted: boolean;
  onEnded: () => void;
  videoRef?: RefObject<HTMLVideoElement | null>;
}

export function VideoPlayer({
  src,
  title,
  isCompleted,
  onEnded,
  videoRef: externalVideoRef,
}: VideoPlayerProps) {
  const internalVideoRef = useRef<HTMLVideoElement | null>(null);
  const activeVideoRef = externalVideoRef ?? internalVideoRef;

  const [hasLoadError, setHasLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const validation = validateVideoUrl(src);

  useEffect(() => {
    setHasLoadError(false);
    setIsPlaying(false);
  }, [src, retryCount]);

  const showConfigError = !validation.isValid;
  const showPlaybackError = validation.isValid && hasLoadError;

  const handlePlayButtonClick = () => {
    const el = activeVideoRef.current;
    if (!el) return;
    void el.play().catch(() => {
      // Native controls remain available if autoplay gesture fails
    });
  };

  return (
    <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-2xl border border-rose-400/50 bg-[#110406] shadow-[0_0_80px_-16px_rgba(244,63,94,0.42)] sm:max-w-[390px]">
      <div className="relative aspect-[9/16] w-full bg-black">
        {showConfigError ? (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#1a0508] to-[#0a0203] p-6 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/30 bg-amber-500/10 text-amber-300">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-white">Video URL needs attention</p>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-rose-100/70">
              {validation.message}
            </p>
            {src && (
              <code className="mt-3 max-w-full truncate rounded-lg border border-white/10 bg-black/50 px-2.5 py-1 text-[11px] text-rose-200/70">
                {src}
              </code>
            )}
          </div>
        ) : showPlaybackError ? (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#1a0508] to-[#0a0203] p-6 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-rose-400/40 bg-rose-500/15 text-rose-300">
              <VideoOff className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-white">Unable to load this video</p>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-rose-100/70">
              {validation.isPlaceholder
                ? 'This video currently points to a placeholder URL. Replace it with a public https:// MP4 URL in src/config/funnelConfig.ts or in /admin.'
                : 'Check that the public https:// video URL is reachable, supports MP4/H.264 playback, and allows cross-origin access on this device.'}
            </p>
            <code className="mt-3 max-w-full truncate rounded-lg border border-white/10 bg-black/50 px-2.5 py-1 text-[11px] text-rose-200/70">
              {src}
            </code>
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-rose-300/30 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-white/15"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Video
            </button>
          </div>
        ) : (
          <>
            <video
              key={`${src}-${retryCount}`}
              ref={activeVideoRef}
              src={src}
              aria-label={title}
              controls
              playsInline
              preload="metadata"
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => {
                setIsPlaying(false);
                onEnded();
              }}
              onError={() => setHasLoadError(true)}
              className="h-full w-full bg-black object-contain"
            />

            {!isPlaying && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/50 via-transparent to-black/20">
                <button
                  type="button"
                  onClick={handlePlayButtonClick}
                  aria-label={`Play ${title}`}
                  className="pointer-events-auto group flex h-16 w-16 items-center justify-center rounded-full border border-white/30 bg-gradient-to-br from-rose-400 to-red-600 text-white shadow-[0_0_38px_rgba(244,63,94,0.75)] ring-8 ring-rose-500/20 transition duration-200 hover:scale-105 hover:ring-rose-500/35 sm:h-20 sm:w-20"
                >
                  <Play className="ml-1 h-7 w-7 fill-white text-white transition-transform group-hover:scale-105 sm:h-8 sm:w-8" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0d0305] px-4 py-2.5 text-xs">
        <span className="font-medium text-rose-100/65">9:16 Player</span>
        {isCompleted ? (
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Completed
          </span>
        ) : (
          <span className="text-rose-100/55">Watch to the end to unlock the next step</span>
        )}
      </div>
    </div>
  );
}
