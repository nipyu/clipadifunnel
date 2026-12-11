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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 id="export-modal-title" className="text-base font-semibold text-slate-900">
              Export Funnel Configuration
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Commit this to{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
                src/config/funnelConfig.ts
              </code>{' '}
              so every device loads identical public video URLs.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close export modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3">
          <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setFormat('ts')}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                format === 'ts'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              TypeScript (funnelConfig.ts)
            </button>
            <button
              type="button"
              onClick={() => setFormat('json')}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                format === 'json'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              JSON
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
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

        <div className="flex-1 overflow-auto bg-slate-950 p-4">
          <pre className="text-xs leading-relaxed text-slate-100">
            <code>{output}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
