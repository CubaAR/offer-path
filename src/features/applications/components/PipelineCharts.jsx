import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const STAGE_COLORS = {
  saved: '#94a3b8',
  applied: '#3157d5',
  screening: '#0284c7',
  technical: '#7c3aed',
  offer: '#059669',
  rejected: '#e11d48',
};

export default function PipelineCharts({ stageCounts, weeklyCounts }) {
  return (
    <div className="grid gap-4 lg:col-span-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <p className="mb-2 text-xs font-semibold text-slate-500">Stage funnel</p>
        <div className="h-[144px] w-full min-w-0">
          <ResponsiveContainer width="100%" height={144} minWidth={0}>
            <BarChart data={stageCounts} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
              <XAxis type="number" allowDecimals={false} hide />
              <YAxis type="category" dataKey="stage" width={68} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#e2e8f0' }} />
              <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={14}>
                {stageCounts.map((entry) => (
                  <Cell key={entry.status} fill={STAGE_COLORS[entry.status] ?? '#64748b'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <p className="mb-2 text-xs font-semibold text-slate-500">Applications per week</p>
        <div className="h-[144px] w-full min-w-0">
          <ResponsiveContainer width="100%" height={144} minWidth={0}>
            <BarChart data={weeklyCounts} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} width={22} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#e2e8f0' }} />
              <Bar dataKey="count" fill="#3157d5" radius={[6, 6, 0, 0]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
