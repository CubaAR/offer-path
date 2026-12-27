import { lazy, Suspense } from 'react';
import { computePipelineMetrics } from '../../../utils/applicationHelpers';
import { TryThisCard } from './TryThisCard';

const LazyPipelineCharts = lazy(() => import('./PipelineCharts'));

export function PipelineStats({ applications }) {
  const metrics = computePipelineMetrics(applications);
  const kpis = [
    { label: 'Total Tracked', value: metrics.totalTracked, tone: 'text-slate-900' },
    { label: 'Active Interviews', value: metrics.activeInterviews, tone: 'text-[#3157d5]' },
    { label: 'Response Rate %', value: `${metrics.responseRate}%`, tone: 'text-emerald-700' },
    {
      label: 'Due Follow-Ups',
      value: metrics.dueFollowUps,
      tone: metrics.dueFollowUps > 0 ? 'text-amber-700' : 'text-slate-900',
    },
  ];

  return (
    <section aria-label="Pipeline analytics" className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="grid grid-cols-2 gap-3 lg:col-span-6">
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <p className="text-xs font-semibold text-slate-500">{kpi.label}</p>
              <p className={`mt-2 text-2xl font-bold tracking-tight ${kpi.tone}`}>{kpi.value}</p>
            </div>
          ))}
        </div>
        <Suspense
          fallback={
            <div className="grid gap-4 lg:col-span-6 lg:grid-cols-2">
              <div className="h-[196px] rounded-2xl border border-slate-200 bg-white p-4" />
              <div className="h-[196px] rounded-2xl border border-slate-200 bg-white p-4" />
            </div>
          }
        >
          <LazyPipelineCharts stageCounts={metrics.stageCounts} weeklyCounts={metrics.weeklyCounts} />
        </Suspense>
      </div>
      <TryThisCard />
    </section>
  );
}
