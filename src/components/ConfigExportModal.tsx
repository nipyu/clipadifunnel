import { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import type { FunnelConfig } from '../types/funnel';
import { serializeFunnelConfigTs } from '../utils/configPersistence';

interface ConfigExportModalProps {
  config: FunnelConfig;
  onClose: () => void;
}

export function ConfigExportModal({ config, onClose }: ConfigExportModalProps) {
  const [format, setFormat] = useState<'ts' | 'json'>('ts');
  const [copied, setCopied] = useState(false);

  const output =
    format === 'ts'
      ? serializeFunnelConfigTs(config)
      : JSON.stringify(config, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permission denied
    }
  };

  const handleDownload = () => {
    const filename = format === 'ts' ? 'funnelConfig.ts' : 'funnelConfig.json';
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-rose-400/25 bg-[#120407] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 id="export-modal-title" className="text-base font-semibold text-white">
              Export Funnel Configuration
            </h2>
            <p className="mt-0.5 text-xs text-rose-100/65">
              Commit this to{' '}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-rose-200">
                src/config/funnelConfig.ts
              </code>{' '}
              so every device loads identical public video URLs.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-rose-200/60 transition hover:bg-white/10 hover:text-white"
            aria-label="Close export modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-black/35 px-5 py-3">
          <div className="inline-flex rounded-full border border-white/15 bg-black/50 p-0.5">
            <button
              type="button"
              onClick={() => setFormat('ts')}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                format === 'ts'
                  ? 'bg-gradient-to-b from-white to-rose-200 text-neutral-950'
                  : 'text-rose-100/70 hover:text-white'
              }`}
            >
              TypeScript (funnelConfig.ts)
            </button>
            <button
              type="button"
              onClick={() => setFormat('json')}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                format === 'json'
                  ? 'bg-gradient-to-b from-white to-rose-200 text-neutral-950'
                  : 'text-rose-100/70 hover:text-white'
              }`}
            >
              JSON
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-white to-rose-200 px-3.5 py-1.5 text-xs font-bold text-neutral-950 transition hover:brightness-105"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-[#070102] p-4">
          <pre className="text-xs leading-relaxed text-rose-50/90">
            <code>{output}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
