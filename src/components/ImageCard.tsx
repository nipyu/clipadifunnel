import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, ImageOff, RefreshCw } from 'lucide-react';
import { validateImageUrl } from '../utils/videoUrl';

interface ImageCardProps {
  src: string;
  title: string;
  alt?: string;
}

export function ImageCard({ src, title, alt }: ImageCardProps) {
  const [hasLoadError, setHasLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const validation = validateImageUrl(src);

  useEffect(() => {
    setHasLoadError(false);
  }, [src, retryCount]);

  const showConfigError = !validation.isValid;
  const showLoadError = validation.isValid && hasLoadError;

  return (
    <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-2xl border border-rose-400/50 bg-[#110406] shadow-[0_0_80px_-16px_rgba(244,63,94,0.42)] sm:max-w-[420px]">
      <div className="relative flex min-h-[240px] w-full items-center justify-center bg-black">
        {showConfigError ? (
          <div className="flex w-full flex-col items-center justify-center bg-gradient-to-b from-[#1a0508] to-[#0a0203] p-6 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/30 bg-amber-500/10 text-amber-300">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-white">Image / GIF URL needs attention</p>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-rose-100/70">
              {validation.message}
            </p>
            {src && (
              <code className="mt-3 max-w-full truncate rounded-lg border border-white/10 bg-black/50 px-2.5 py-1 text-[11px] text-rose-200/70">
                {src}
              </code>
            )}
          </div>
        ) : showLoadError ? (
          <div className="flex w-full flex-col items-center justify-center bg-gradient-to-b from-[#1a0508] to-[#0a0203] p-6 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-rose-400/40 bg-rose-500/15 text-rose-300">
              <ImageOff className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-white">Unable to load image / GIF</p>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-rose-100/70">
              {validation.isPlaceholder
                ? 'This card currently points to a placeholder URL. Replace it with a public https:// image or GIF URL in /admin.'
                : 'Check that the public https:// image or GIF URL is reachable and allows image loading on this device.'}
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
              Retry Image
            </button>
          </div>
        ) : (
          <img
            key={`${src}-${retryCount}`}
            src={src}
            alt={alt?.trim() || title}
            onError={() => setHasLoadError(true)}
            className="block max-h-[680px] w-full bg-black object-contain"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0d0305] px-4 py-2.5 text-xs">
        <span className="font-medium text-rose-100/65">
          {alt?.trim() || 'Visual Guide'}
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Ready to continue
        </span>
      </div>
    </div>
  );
}
