import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { api } from '../lib/api';
import { useWorkspace } from '../context/WorkspaceContext';

export function AnalyticsPage() {
  const [range, setRange] = useState<'7D' | '30D' | '90D'>('30D');
  const { activeWorkspaceId } = useWorkspace();

  const { data } = useQuery({
    queryKey: ['dashboard-stats', range, activeWorkspaceId],
    enabled: Boolean(activeWorkspaceId),
    queryFn: async () => {
      const { data } = await api.get('/dashboard/stats', {
        params: { range, workspaceId: activeWorkspaceId },
      });
      return data.data;
    },
  });

  const stats = data?.stats || { totalProjects: 0, completedTasks: 0, pendingTasks: 0, githubRepos: 0 };
  const chartData = data?.chartData || [];
  const total = stats.completedTasks + stats.pendingTasks;
  const rate = total > 0 ? Math.round((stats.completedTasks / total) * 100) : 0;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-white tracking-[-0.02em]">Analytics</h1>
        <div className="flex items-center gap-1 bg-[#121216] p-1 rounded-md border border-[#1F1F25]">
          {(['7D', '30D', '90D'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                range === r ? 'bg-[#22242D] text-zinc-100' : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-[#1F1F25] border border-[#1F1F25] rounded-xl overflow-hidden">
        <div className="bg-[#121216] p-5">
          <p className="text-xs text-zinc-400">Projects</p>
          <p className="text-2xl sm:text-3xl font-semibold text-zinc-100 tabular-nums mt-1.5">{stats.totalProjects}</p>
        </div>
        <div className="bg-[#121216] p-5">
          <p className="text-xs text-zinc-400">Completed</p>
          <p className="text-2xl sm:text-3xl font-semibold text-emerald-400 tabular-nums mt-1.5">{stats.completedTasks}</p>
        </div>
        <div className="bg-[#121216] p-5">
          <p className="text-xs text-zinc-400">Open tasks</p>
          <p className="text-2xl sm:text-3xl font-semibold text-amber-400 tabular-nums mt-1.5">{stats.pendingTasks}</p>
        </div>
        <div className="bg-[#121216] p-5">
          <p className="text-xs text-zinc-400">Completion rate</p>
          <p className="text-2xl sm:text-3xl font-semibold text-blue-400 tabular-nums mt-1.5">{rate}%</p>
        </div>
      </div>

      <div className="bg-[#121216] border border-[#1F1F25] rounded-xl p-6">
        <h2 className="text-sm font-semibold text-zinc-100 mb-5">Task throughput ({range})</h2>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E2029" vertical={false} />
              <XAxis dataKey="name" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0E0F13', borderColor: '#22242D', borderRadius: '6px', fontSize: '12px' }}
              />
              <Bar dataKey="completed" name="Completed" fill="#10B981" radius={[3, 3, 0, 0]} />
              <Bar dataKey="created" name="Created" fill="#3B82F6" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
