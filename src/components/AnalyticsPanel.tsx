import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  MousePointerClick,
  PlayCircle,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import type { AnalyticsData, RedirectButton } from '../types/funnel';
import { fetchAdminAnalytics, resetAdminAnalytics } from '../utils/analytics';

interface AnalyticsPanelProps {
  passcode: string;
  redirectButtons: RedirectButton[];
}

function pct(part: number, whole: number): string {
  if (whole <= 0) return '0%';
  return `${Math.round((part / whole) * 100)}%`;
}

export function AnalyticsPanel({ passcode, redirectButtons }: AnalyticsPanelProps) {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [apiAvailable, setApiAvailable] = useState(true);
  const [kvBound, setKvBound] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminAnalytics(passcode);
      setData(res.analytics);
      setApiAvailable(res.apiAvailable);
      setKvBound(res.kvBound);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [passcode]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleReset = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    setResetting(true);
    setError('');
    try {
      const cleared = await resetAdminAnalytics(passcode);
      setData(cleared);
      setConfirmReset(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset analytics.');
    } finally {
      setResetting(false);
    }
  };

  const totals = data?.totals ?? {
    pageViews: 0,
    videoPlays: 0,
    videoCompletes: 0,
    ctaClicks: 0,
  };

  const funnelStages = [
    { label: 'Visitors (Sessions)', value: totals.pageViews, color: 'bg-slate-900' },
    { label: 'Video Plays', value: totals.videoPlays, color: 'bg-indigo-600' },
    { label: 'Video Completed', value: totals.videoCompletes, color: 'bg-emerald-600' },
    { label: 'Watch Tutorials Clicks', value: totals.ctaClicks, color: 'bg-rose-600' },
  ];
  const maxStage = Math.max(1, ...funnelStages.map((s) => s.value));

  // Merge configured buttons with any tracked button IDs so counts match current & past buttons
  const buttonRows = (() => {
    const map = new Map<string, { id: string; label: string; clicks: number }>();
    for (const btn of redirectButtons) {
      const tracked = data?.buttonClicks[btn.id];
      map.set(btn.id, {
        id: btn.id,
        label: btn.label,
        clicks: tracked?.clicks ?? 0,
      });
    }
    if (data?.buttonClicks) {
      for (const [id, info] of Object.entries(data.buttonClicks)) {
        if (!map.has(id)) {
          map.set(id, { id, label: info.label, clicks: info.clicks });
        }
      }
    }
    return Array.from(map.values());
  })();

  const dailyRows = Object.entries(data?.daily ?? {})
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 14);

  return (
    <div className="mt-6 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <BarChart3 className="h-4 w-4 text-slate-700" />
            Funnel Analytics
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {data?.updatedAt
              ? `Last recorded event: ${new Date(data.updatedAt).toLocaleString()}`
              : 'Tracks session visits, video plays, completions, and button clicks.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {apiAvailable && kvBound && (
            <button
              type="button"
              disabled={resetting}
              onClick={() => void handleReset()}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                confirmReset
                  ? 'border-rose-600 bg-rose-600 text-white hover:bg-rose-700'
                  : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {resetting
                ? 'Resetting...'
                : confirmReset
                  ? 'Confirm Reset'
                  : 'Reset Stats'}
            </button>
          )}
        </div>
      </div>

      {(!apiAvailable || !kvBound) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          {!apiAvailable
            ? 'Running in local preview (localhost). Live analytics are collected automatically once deployed on Cloudflare.'
            : 'FUNNEL_KV is not bound yet. Bind FUNNEL_KV in Cloudflare Dashboard to store live analytics.'}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>Visitors</span>
            <Users className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {totals.pageViews.toLocaleString()}
          </div>
          <p className="mt-1 text-xs text-slate-500">Unique browser sessions</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>Video Plays</span>
            <PlayCircle className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {totals.videoPlays.toLocaleString()}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {pct(totals.videoPlays, totals.pageViews)} of visitors pressed play
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>Video Completed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {totals.videoCompletes.toLocaleString()}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {pct(totals.videoCompletes, totals.videoPlays)} of plays finished
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>Watch Tutorials</span>
            <MousePointerClick className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
            {totals.ctaClicks.toLocaleString()}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {pct(totals.ctaClicks, totals.pageViews)} visitor conversion
          </p>
        </div>
      </div>

      {/* Funnel Breakdown + Bottom Link Clicks */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900">Funnel Step Conversion</h3>
          <div className="mt-4 space-y-4">
            {funnelStages.map((stage) => {
              const widthPct = Math.round((stage.value / maxStage) * 100);
              return (
                <div key={stage.label}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{stage.label}</span>
                    <span className="font-semibold tabular-nums text-slate-900">
                      {stage.value.toLocaleString()} ({pct(stage.value, totals.pageViews)})
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${stage.color}`}
                      style={{ width: `${stage.value > 0 ? Math.max(4, widthPct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900">
            Bottom Action Button Clicks
          </h3>
          {buttonRows.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No action buttons configured.</p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {buttonRows.map((row) => (
                <div
                  key={row.id}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <span className="font-medium text-slate-800">{row.label}</span>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-0.5 text-xs font-semibold tabular-nums text-slate-900">
                    {row.clicks.toLocaleString()} clicks
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Daily Activity Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900">Daily Breakdown (UTC)</h3>
        {dailyRows.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">
            No daily events recorded yet. Once visitors open your funnel, daily totals appear here.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-semibold">Date</th>
                  <th className="py-2 pr-4 font-semibold">Visitors</th>
                  <th className="py-2 pr-4 font-semibold">Plays</th>
                  <th className="py-2 pr-4 font-semibold">Completed</th>
                  <th className="py-2 font-semibold">Watch Tutorials</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {dailyRows.map(([day, stats]) => (
                  <tr key={day}>
                    <td className="py-2 pr-4 font-medium text-slate-900">{day}</td>
                    <td className="py-2 pr-4 tabular-nums">{stats.pageViews}</td>
                    <td className="py-2 pr-4 tabular-nums">{stats.videoPlays}</td>
                    <td className="py-2 pr-4 tabular-nums">{stats.videoCompletes}</td>
                    <td className="py-2 tabular-nums">{stats.ctaClicks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
