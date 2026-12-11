import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Play,
  RefreshCw,
  VideoOff,
} from 'lucide-react';
import { validateVideoUrl } from '../utils/videoUrl';

interface VideoPlayerProps {
  src: string;
  title: string;
  isCompleted: boolean;
  onEnded: () => void;
  onFirstPlay?: () => void;
  videoRef?: RefObject<HTMLVideoElement | null>;
}

function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${minutes}:${pad(seconds)}`;
}

export function VideoPlayer({
  src,
  title,
  isCompleted,
  onEnded,
  onFirstPlay,
  videoRef: externalVideoRef,
}: VideoPlayerProps) {
  const internalVideoRef = useRef<HTMLVideoElement | null>(null);
  const activeVideoRef = externalVideoRef ?? internalVideoRef;
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const hasReportedPlayRef = useRef(false);

  const [hasLoadError, setHasLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState<number | null>(null);
  const [currentTime, setCurrentTime] = useState(0);

  const validation = validateVideoUrl(src);

  const updateProgressBarDom = (time: number, total: number | null) => {
    const bar = progressBarRef.current;
    if (!bar) return;
    if (isCompleted) {
      bar.style.transform = 'scaleX(0)';
      return;
    }
    if (total !== null && total > 0) {
      const ratio = Math.max(0, Math.min(1, (total - time) / total));
      bar.style.transform = `scaleX(${ratio})`;
    } else {
      bar.style.transform = 'scaleX(1)';
    }
  };

  useEffect(() => {
    setHasLoadError(false);
    setIsPlaying(false);
    setDuration(null);
    setCurrentTime(0);
    hasReportedPlayRef.current = false;
    updateProgressBarDom(0, null);
  }, [src, retryCount]);

  // Smooth 60fps progress updates while the video is playing
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;

    const syncTime = () => {
      const el = activeVideoRef.current;
      if (el) {
        const nextDuration =
          Number.isFinite(el.duration) && el.duration > 0 ? el.duration : duration;
        if (nextDuration !== duration && nextDuration !== null) {
          setDuration(nextDuration);
        }
        setCurrentTime(el.currentTime);
        updateProgressBarDom(el.currentTime, nextDuration);
      }
      rafId = window.requestAnimationFrame(syncTime);
    };

    rafId = window.requestAnimationFrame(syncTime);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, activeVideoRef, duration, isCompleted]);

  const showConfigError = !validation.isValid;
  const showPlaybackError = validation.isValid && hasLoadError;

  const handlePlayButtonClick = () => {
    const el = activeVideoRef.current;
    if (!el) return;
    void el.play().catch(() => {
      // Native controls remain available if autoplay gesture fails
    });
  };

  const syncMetadata = (el: HTMLVideoElement) => {
    const nextDuration =
      Number.isFinite(el.duration) && el.duration > 0 ? el.duration : null;
    if (nextDuration !== null) {
      setDuration(nextDuration);
    }
    const nextTime = el.currentTime || 0;
    setCurrentTime(nextTime);
    updateProgressBarDom(nextTime, nextDuration ?? duration);
  };

  const remainingSeconds =
    duration !== null ? Math.max(0, duration - currentTime) : null;
  const remainingPercent =
    duration !== null && duration > 0
      ? Math.max(0, Math.min(100, ((duration - currentTime) / duration) * 100))
      : 100;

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
              onLoadedMetadata={(e) => syncMetadata(e.currentTarget)}
              onDurationChange={(e) => syncMetadata(e.currentTarget)}
              onTimeUpdate={(e) => {
                setCurrentTime(e.currentTarget.currentTime);
                updateProgressBarDom(e.currentTarget.currentTime, duration);
              }}
              onSeeked={(e) => {
                setCurrentTime(e.currentTarget.currentTime);
                updateProgressBarDom(e.currentTarget.currentTime, duration);
              }}
              onPlay={() => {
                setIsPlaying(true);
                if (!hasReportedPlayRef.current) {
                  hasReportedPlayRef.current = true;
                  onFirstPlay?.();
                }
              }}
              onPlaying={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={(e) => {
                setIsPlaying(false);
                if (Number.isFinite(e.currentTarget.duration)) {
                  setCurrentTime(e.currentTarget.duration);
                }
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

      {/* Countdown Timer & Backward Bar */}
      <div className="border-t border-white/10 bg-[#0d0305] px-4 py-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          {isCompleted ? (
            <>
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Unlocked
              </span>
              <span className="tabular-nums font-semibold text-emerald-300">
                0:00 remaining
              </span>
            </>
          ) : remainingSeconds !== null ? (
            <>
              <span className="inline-flex items-center gap-1.5 font-medium text-rose-100/75">
                {isPlaying ? (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-rose-400" />
                ) : (
                  <Clock className="h-3.5 w-3.5 text-rose-300/80" />
                )}
                {isPlaying ? 'Unlocking in' : 'Watch to unlock'}
              </span>
              <span className="tabular-nums text-sm font-bold text-white">
                {formatTime(remainingSeconds)}
              </span>
            </>
          ) : (
            <>
              <span className="font-medium text-rose-100/65">9:16 Player</span>
              <span className="text-rose-100/55">
                Watch to the end to unlock the next step
              </span>
            </>
          )}
        </div>

        {/* Backward Countdown Bar */}
        <div
          className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10"
          role="progressbar"
          aria-label="Remaining video time"
          aria-valuenow={isCompleted ? 0 : Math.round(remainingPercent)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            ref={progressBarRef}
            className={`h-full w-full origin-left will-change-transform rounded-full ${
              isCompleted
                ? 'bg-emerald-400'
                : 'bg-gradient-to-r from-rose-500 via-red-400 to-rose-200 shadow-[0_0_12px_rgba(244,63,94,0.65)]'
            }`}
            style={{
              transform: `scaleX(${isCompleted ? 0 : remainingPercent / 100})`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
