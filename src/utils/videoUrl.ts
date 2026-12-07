import type { VideoValidationResult } from '../types/funnel';

const PLACEHOLDER_HOST_MARKERS = ['pub-your-r2-id.r2.dev', 'example.com', 'your-bucket'];

export function validateVideoUrl(rawUrl: string): VideoValidationResult {
  const url = rawUrl.trim();

  if (!url) {
    return {
      isValid: false,
      isBlob: false,
      isPlaceholder: false,
      level: 'error',
      message: 'No video URL is configured. Add a public https:// MP4 URL in funnelConfig.ts or /admin.',
    };
  }

  if (url.startsWith('blob:')) {
    return {
      isValid: false,
      isBlob: true,
      isPlaceholder: false,
      level: 'error',
      message:
        'Local blob: URLs only work in the browser session where they were created and will fail on other devices. Use a public https:// video URL (e.g., Cloudflare R2).',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return {
      isValid: false,
      isBlob: false,
      isPlaceholder: false,
      level: 'error',
      message: 'Invalid URL format. Enter a complete https:// link to a publicly accessible video file.',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
    return {
      isValid: false,
      isBlob: false,
      isPlaceholder: false,
      level: 'warning',
      message: 'Use an https:// URL so browsers on mobile and desktop devices do not block mixed-content playback.',
    };
  }

  const isPlaceholder = PLACEHOLDER_HOST_MARKERS.some((marker) =>
    parsed.hostname.toLowerCase().includes(marker)
  );

  if (isPlaceholder) {
    return {
      isValid: true,
      isBlob: false,
      isPlaceholder: true,
      level: 'warning',
      message:
        'Placeholder URL detected. Replace it with your live public https:// MP4 URL (e.g., Cloudflare R2) in src/config/funnelConfig.ts or /admin.',
    };
  }

  return {
    isValid: true,
    isBlob: false,
    isPlaceholder: false,
    level: 'ok',
  };
}

export function sanitizeExternalUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '#';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Fall back safely below
  }
  return '#';
}
