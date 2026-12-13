import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  MousePointerClick,
  PlayCircle,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  AnalyticsData,
  AnalyticsTotals,
  ButtonClickMap,
  RedirectButton,
} from '../types/funnel';
import { fetchAdminAnalytics, resetAdminAnalytics } from '../utils/analytics';

interface AnalyticsPanelProps {
  passcode: string;
  redirectButtons: RedirectButton[];
}

type DatePreset =
  | 'overall'
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'this_month'
  | 'custom';

function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getPresetRange(preset: Exclude<DatePreset, 'overall' | 'custom'>): {
  from: string;
  to: string;
} {
  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  const todayKey = toUtcDateKey(todayUtc);

  if (preset === 'today') {
    return { from: todayKey, to: todayKey };
  }

  if (preset === 'yesterday') {
    const yest = new Date(todayUtc);
    yest.setUTCDate(yest.getUTCDate() - 1);
    const yestKey = toUtcDateKey(yest);
    return { from: yestKey, to: yestKey };
  }

  if (preset === 'this_week') {
    const dayOfWeek = todayUtc.getUTCDay(); // 0=Sun..6=Sat
    const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const monday = new Date(todayUtc);
    monday.setUTCDate(monday.getUTCDate() - diffToMonday);
    return { from: toUtcDateKey(monday), to: todayKey };
  }

  // this_month
  const firstOfMonth = new Date(
    Date.UTC(todayUtc.getUTCFullYear(), todayUtc.getUTCMonth(), 1)
  );
  return { from: toUtcDateKey(firstOfMonth), to: todayKey };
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

  // Filter state: Total Overall on first preview
  const [preset, setPreset] = useState<DatePreset>('overall');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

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

  const handlePresetChange = (nextPreset: DatePreset) => {
    setPreset(nextPreset);
    if (nextPreset === 'overall') {
      setDateFrom('');
      setDateTo('');
    } else if (nextPreset !== 'custom') {
      const range = getPresetRange(nextPreset);
      setDateFrom(range.from);
      setDateTo(range.to);
    }
  };

  const handleDateFromChange = (value: string) => {
    setDateFrom(value);
    if (!value && !dateTo) {
      setPreset('overall');
    } else {
      setPreset('custom');
    }
  };

  const handleDateToChange = (value: string) => {
    setDateTo(value);
    if (!dateFrom && !value) {
      setPreset('overall');
    } else {
      setPreset('custom');
    }
  };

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

  const isFiltered = preset !== 'overall' && (Boolean(dateFrom) || Boolean(dateTo));

  const { totals, activeButtonClicks, dailyRows } = useMemo(() => {
    const allDaily = Object.entries(data?.daily ?? {}).sort(([a], [b]) =>
      b.localeCompare(a)
    );

    if (!isFiltered) {
      return {
        totals: data?.totals ?? {
          pageViews: 0,
          videoPlays: 0,
          videoCompletes: 0,
          ctaClicks: 0,
        },
        activeButtonClicks: data?.buttonClicks ?? {},
        dailyRows: allDaily.slice(0, 14),
      };
    }

    const startBound =
      dateFrom && dateTo && dateFrom > dateTo ? dateTo : dateFrom;
    const endBound =
      dateFrom && dateTo && dateFrom > dateTo ? dateFrom : dateTo;

    const matchingDaily = allDaily.filter(([dayKey]) => {
      if (startBound && dayKey < startBound) return false;
      if (endBound && dayKey > endBound) return false;
      return true;
    });

    const summedTotals: AnalyticsTotals = {
      pageViews: 0,
      videoPlays: 0,
      videoCompletes: 0,
      ctaClicks: 0,
    };
    const summedButtons: ButtonClickMap = {};

    for (const [, entry] of matchingDaily) {
      summedTotals.pageViews += entry.pageViews ?? 0;
      summedTotals.videoPlays += entry.videoPlays ?? 0;
      summedTotals.videoCompletes += entry.videoCompletes ?? 0;
      summedTotals.ctaClicks += entry.ctaClicks ?? 0;

      if (entry.buttonClicks) {
        for (const [id, info] of Object.entries(entry.buttonClicks)) {
          const prev = summedButtons[id];
          summedButtons[id] = {
            label: info.label || prev?.label || id,
            clicks: (prev?.clicks ?? 0) + (info.clicks ?? 0),
          };
        }
      }
    }

    return {
      totals: summedTotals,
      activeButtonClicks: summedButtons,
      dailyRows: matchingDaily,
    };
  }, [data, isFiltered, dateFrom, dateTo]);

  const funnelStages = [
    { label: 'Visitors (Sessions)', value: totals.pageViews, color: 'bg-slate-900' },
    { label: 'Video Plays', value: totals.videoPlays, color: 'bg-indigo-600' },
    { label: 'Video Completed', value: totals.videoCompletes, color: 'bg-emerald-600' },
    { label: 'Watch Tutorials Clicks', value: totals.ctaClicks, color: 'bg-rose-600' },
  ];
  const maxStage = Math.max(1, ...funnelStages.map((s) => s.value));

  const buttonRows = useMemo(() => {
    const map = new Map<string, { id: string; label: string; clicks: number }>();
    for (const btn of redirectButtons) {
      const tracked = activeButtonClicks[btn.id];
      map.set(btn.id, {
        id: btn.id,
        label: btn.label,
        clicks: tracked?.clicks ?? 0,
      });
    }
    for (const [id, info] of Object.entries(activeButtonClicks)) {
      if (!map.has(id)) {
        map.set(id, { id, label: info.label, clicks: info.clicks });
      }
    }
    return Array.from(map.values());
  }, [redirectButtons, activeButtonClicks]);

  return (
    <div className="mt-6 space-y-6">
      {/* Header + Mobile-Friendly Filter Controls */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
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

        {/* Left: Preset Dropdown | Right: Date From & To Slicer */}
        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full sm:w-52">
            <label
              htmlFor="analytics-preset"
              className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500"
            >
              <Calendar className="h-3.5 w-3.5" />
              Timeframe
            </label>
            <select
              id="analytics-preset"
              value={preset}
              onChange={(e) => handlePresetChange(e.target.value as DatePreset)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              <option value="overall">Total Overall</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="this_week">This Week</option>
              <option value="this_month">This Month</option>
              {preset === 'custom' && <option value="custom">Custom Range</option>}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-end">
            <div className="min-w-0">
              <label
                htmlFor="analytics-date-from"
                className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
              >
                From (UTC)
              </label>
              <input
                id="analytics-date-from"
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(e) => handleDateFromChange(e.target.value)}
                className="mt-1.5 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none sm:w-auto sm:px-3 sm:text-sm"
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="analytics-date-to"
                className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
              >
                To (UTC)
              </label>
              <input
                id="analytics-date-to"
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(e) => handleDateToChange(e.target.value)}
                className="mt-1.5 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none sm:w-auto sm:px-3 sm:text-sm"
              />
            </div>

            {isFiltered && (
              <button
                type="button"
                onClick={() => handlePresetChange('overall')}
                className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 sm:col-span-1"
              >
                Overall
              </button>
            )}
          </div>
        </div>
      </div>

      {(!apiAvailable || !kvBound) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          {!apiAvailable
            ? typeof window !== 'undefined' &&
              (window.location.hostname === 'localhost' ||
                window.location.hostname === '127.0.0.1')
              ? 'Running in local preview (localhost). Live analytics are collected automatically once deployed on Cloudflare.'
              : 'The /api/analytics backend is not active on this deployment yet. Deploy the latest commit with Pages Functions / Worker and bind FUNNEL_KV.'
            : 'FUNNEL_KV is not bound yet. Bind FUNNEL_KV (clipadifunnel-config) in Cloudflare Dashboard -> Settings -> Bindings to store live analytics.'}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">
            <span>Visitors</span>
            <Users className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 text-xl font-bold tabular-nums text-slate-900 sm:text-2xl">
            {totals.pageViews.toLocaleString()}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
            Unique sessions
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">
            <span>Video Plays</span>
            <PlayCircle className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 text-xl font-bold tabular-nums text-slate-900 sm:text-2xl">
            {totals.videoPlays.toLocaleString()}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
            {pct(totals.videoPlays, totals.pageViews)} of visitors
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">
            <span>Completed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-xl font-bold tabular-nums text-slate-900 sm:text-2xl">
            {totals.videoCompletes.toLocaleString()}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
            {pct(totals.videoCompletes, totals.videoPlays)} of plays
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">
            <span>Watch Tutorials</span>
            <MousePointerClick className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 text-xl font-bold tabular-nums text-slate-900 sm:text-2xl">
            {totals.ctaClicks.toLocaleString()}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
            {pct(totals.ctaClicks, totals.pageViews)} conversion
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
            {isFiltered
              ? 'No events recorded in this date range.'
              : 'No daily events recorded yet. Once visitors open your funnel, daily totals appear here.'}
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
