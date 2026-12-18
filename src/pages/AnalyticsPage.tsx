import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { AlertCircle, CheckSquare, Tag, Users } from 'lucide-react';
import { api } from '../lib/api';
import { getLabelStyle } from '../lib/labels';
import { useWorkspace } from '../context/WorkspaceContext';
import { UserAvatar } from '../components/UserAvatar';

interface AnalyticsData {
  stats: {
    totalProjects: number;
    completedTasks: number;
    pendingTasks: number;
    overdueCount?: number;
    githubRepos: number;
  };
  statusBreakdown?: {
    todo: number;
    'in-progress': number;
    review: number;
    done: number;
  };
  priorityBreakdown?: {
    high: { total: number; open: number };
    medium: { total: number; open: number };
    low: { total: number; open: number };
  };
  memberWorkload?: Array<{
    userId: string;
    name: string;
    avatar?: string;
    assigned: number;
    completed: number;
    inProgress: number;
  }>;
  subtaskStats?: { total: number; completed: number };
  labelCounts?: Array<{ label: string; count: number }>;
  chartData: Array<{ name: string; completed: number; created: number }>;
}

const STATUS_META = [
  { key: 'todo', label: 'To Do', color: '#71717A' },
  { key: 'in-progress', label: 'In Progress', color: '#3B82F6' },
  { key: 'review', label: 'Review', color: '#F59E0B' },
  { key: 'done', label: 'Done', color: '#10B981' },
] as const;

const PRIORITY_META = [
  { key: 'high', label: 'High', bar: 'bg-rose-500', text: 'text-rose-400' },
  { key: 'medium', label: 'Medium', bar: 'bg-amber-500', text: 'text-amber-400' },
  { key: 'low', label: 'Low', bar: 'bg-zinc-500', text: 'text-zinc-400' },
] as const;

export function AnalyticsPage() {
  const [range, setRange] = useState<'7D' | '30D' | '90D'>('30D');
  const { activeWorkspaceId } = useWorkspace();

  const { data } = useQuery<AnalyticsData>({
    queryKey: ['dashboard-stats', range, activeWorkspaceId],
    enabled: Boolean(activeWorkspaceId),
    queryFn: async () => {
      const { data } = await api.get('/dashboard/stats', {
        params: { range, workspaceId: activeWorkspaceId },
      });
      return data.data;
    },
  });

  const stats = data?.stats || {
    totalProjects: 0,
    completedTasks: 0,
    pendingTasks: 0,
    overdueCount: 0,
    githubRepos: 0,
  };
  const chartData = data?.chartData || [];
  const total = stats.completedTasks + stats.pendingTasks;
  const rate = total > 0 ? Math.round((stats.completedTasks / total) * 100) : 0;

  const statusBreakdown = data?.statusBreakdown || {
    todo: 0,
    'in-progress': 0,
    review: 0,
    done: 0,
  };
  const statusPieData = STATUS_META.map((item) => ({
    name: item.label,
    value: statusBreakdown[item.key],
    color: item.color,
  })).filter((entry) => entry.value > 0);

  const priorityBreakdown = data?.priorityBreakdown || {
    high: { total: 0, open: 0 },
    medium: { total: 0, open: 0 },
    low: { total: 0, open: 0 },
  };
  const memberWorkload = data?.memberWorkload || [];
  const subtaskStats = data?.subtaskStats || { total: 0, completed: 0 };
  const subtaskPct =
    subtaskStats.total > 0 ? Math.round((subtaskStats.completed / subtaskStats.total) * 100) : 0;
  const labelCounts = data?.labelCounts || [];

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

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-[#1F1F25] border border-[#1F1F25] rounded-xl overflow-hidden">
        <div className="bg-[#121216] p-5">
          <p className="text-xs text-zinc-400">Projects</p>
          <p className="text-2xl sm:text-3xl font-semibold text-zinc-100 tabular-nums mt-1.5">
            {stats.totalProjects}
          </p>
        </div>
        <div className="bg-[#121216] p-5">
          <p className="text-xs text-zinc-400">Completed</p>
          <p className="text-2xl sm:text-3xl font-semibold text-emerald-400 tabular-nums mt-1.5">
            {stats.completedTasks}
          </p>
        </div>
        <div className="bg-[#121216] p-5">
          <p className="text-xs text-zinc-400">Open tasks</p>
          <div className="flex items-baseline gap-2.5 mt-1.5">
            <p className="text-2xl sm:text-3xl font-semibold text-amber-400 tabular-nums">
              {stats.pendingTasks}
            </p>
            {(stats.overdueCount || 0) > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-400 tabular-nums">
                <AlertCircle className="w-3 h-3" aria-hidden="true" />
                {stats.overdueCount} overdue
              </span>
            )}
          </div>
        </div>
        <div className="bg-[#121216] p-5">
          <p className="text-xs text-zinc-400">Completion rate</p>
          <p className="text-2xl sm:text-3xl font-semibold text-blue-400 tabular-nums mt-1.5">
            {rate}%
          </p>
        </div>
      </div>

      {/* Throughput Chart */}
      <div className="bg-[#121216] border border-[#1F1F25] rounded-xl p-6">
        <h2 className="text-sm font-semibold text-zinc-100 mb-5">Task throughput ({range})</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E2029" vertical={false} />
              <XAxis dataKey="name" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis
                stroke="#71717A"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0E0F13',
                  borderColor: '#22242D',
                  borderRadius: '6px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="completed" name="Completed" fill="#10B981" radius={[3, 3, 0, 0]} />
              <Bar dataKey="created" name="Created" fill="#3B82F6" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Status & Priority Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-[#121216] border border-[#1F1F25] rounded-xl p-6">
          <h2 className="text-sm font-semibold text-zinc-100 mb-4">Status distribution</h2>
          {total === 0 ? (
            <p className="text-xs text-zinc-500 py-8 text-center">No tasks yet in this workspace.</p>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="h-44 w-44 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusPieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={72}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {statusPieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0E0F13',
                        borderColor: '#22242D',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 w-full space-y-2.5">
                {STATUS_META.map((item) => {
                  const count = statusBreakdown[item.key];
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  return (
                    <div key={item.key} className="flex items-center justify-between gap-3 text-xs">
                      <span className="inline-flex items-center gap-2 text-zinc-300">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                          aria-hidden="true"
                        />
                        {item.label}
                      </span>
                      <span className="text-zinc-400 tabular-nums">
                        <strong className="text-zinc-100 font-medium">{count}</strong> · {pct}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        <section className="bg-[#121216] border border-[#1F1F25] rounded-xl p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100 mb-4">Priority mix</h2>
            <div className="space-y-3.5">
              {PRIORITY_META.map((item) => {
                const entry = priorityBreakdown[item.key];
                const pct = total > 0 ? Math.round((entry.total / total) * 100) : 0;
                return (
                  <div key={item.key}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className={`font-medium ${item.text}`}>{item.label}</span>
                      <span className="text-zinc-400 tabular-nums">
                        {entry.open} open / {entry.total} total ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-[#09090B] rounded-full overflow-hidden">
                      <div
                        className={`h-full ${item.bar} transition-all duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[#1F1F25]">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-zinc-300 font-medium">
                <CheckSquare className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                Subtask checklists
              </span>
              <span className="text-zinc-400 tabular-nums">
                {subtaskStats.completed}/{subtaskStats.total} ({subtaskPct}%)
              </span>
            </div>
            <div className="h-1.5 bg-[#09090B] rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${subtaskPct}%` }}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Team Workload & Top Labels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="lg:col-span-2 bg-[#121216] border border-[#1F1F25] rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-4 h-4 text-zinc-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-zinc-100">Team workload</h2>
          </div>

          {memberWorkload.length === 0 ? (
            <p className="text-xs text-zinc-500 py-6 text-center">No assigned tasks yet.</p>
          ) : (
            <div className="space-y-3.5">
              {memberWorkload.map((member) => {
                const donePct =
                  member.assigned > 0 ? Math.round((member.completed / member.assigned) * 100) : 0;
                return (
                  <div key={member.userId} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserAvatar
                          user={{ name: member.name, avatar: member.avatar }}
                          size={24}
                        />
                        <span className="text-xs font-medium text-zinc-200 truncate">
                          {member.name}
                        </span>
                      </div>
                      <span className="text-[11px] text-zinc-400 tabular-nums shrink-0">
                        {member.completed}/{member.assigned} done
                        {member.inProgress > 0 ? ` · ${member.inProgress} active` : ''}
                      </span>
                    </div>
                    <div className="h-1.5 bg-[#09090B] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 transition-all duration-300"
                        style={{ width: `${donePct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-[#121216] border border-[#1F1F25] rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Tag className="w-4 h-4 text-zinc-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-zinc-100">Top labels</h2>
          </div>

          {labelCounts.length === 0 ? (
            <p className="text-xs text-zinc-500 py-6 text-center">
              Add labels to tasks on any project board to track categories here.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {labelCounts.map((entry) => (
                <span
                  key={entry.label}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border ${getLabelStyle(entry.label)}`}
                >
                  {entry.label}
                  <span className="text-[10px] opacity-80 tabular-nums">{entry.count}</span>
                </span>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
