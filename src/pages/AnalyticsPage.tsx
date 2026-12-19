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
import { useTheme } from '../context/ThemeContext';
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

export function AnalyticsPage() {
  const [range, setRange] = useState<'7D' | '30D' | '90D'>('30D');
  const { activeWorkspaceId } = useWorkspace();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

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

  const statusMeta = [
    { key: 'todo', label: 'To do', color: isDark ? '#58606E' : '#B6BFCC' },
    { key: 'in-progress', label: 'In progress', color: isDark ? '#36B5AD' : '#0B6E69' },
    { key: 'review', label: 'Review', color: isDark ? '#E0A04A' : '#B4690E' },
    { key: 'done', label: 'Done', color: isDark ? '#EEF0F3' : '#111318' },
  ] as const;

  const priorityMeta = [
    { key: 'high', label: 'High', bar: 'bg-[var(--danger)]', text: 'text-[var(--danger)]' },
    { key: 'medium', label: 'Medium', bar: 'bg-[var(--warn)]', text: 'text-[var(--warn)]' },
    { key: 'low', label: 'Low', bar: 'bg-[var(--border-strong)]', text: 'text-[var(--ink-secondary)]' },
  ] as const;

  const statusBreakdown = data?.statusBreakdown || {
    todo: 0,
    'in-progress': 0,
    review: 0,
    done: 0,
  };
  const statusPieData = statusMeta
    .map((item) => ({
      name: item.label,
      value: statusBreakdown[item.key],
      color: item.color,
    }))
    .filter((entry) => entry.value > 0);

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

  const barCompleted = isDark ? '#36B5AD' : '#0B6E69';
  const barCreated = isDark ? '#4B5361' : '#C3CBD6';
  const gridColor = isDark ? '#252930' : '#E5E8EE';
  const tickColor = isDark ? '#76808F' : '#687285';
  const tooltipStyle = {
    backgroundColor: isDark ? '#171A1E' : '#FFFFFF',
    borderColor: isDark ? '#252930' : '#DDE2E9',
    color: isDark ? '#EEF0F3' : '#111318',
    borderRadius: '6px',
    fontSize: '12px',
    boxShadow: isDark ? 'none' : '0 6px 18px rgba(17,19,24,0.08)',
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-semibold tracking-[-0.03em] leading-[1.1] text-[var(--ink-primary)]">
            Analytics
          </h1>
          <p className="text-[13.5px] text-[var(--ink-muted)] mt-1.5">
            Delivery throughput, workload distribution, and task quality across the workspace.
          </p>
        </div>

        <div className="flex items-center gap-4 border-b border-[var(--border-subtle)]">
          {(['7D', '30D', '90D'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`pb-2 text-xs font-medium -mb-px border-b-2 transition-colors ${
                range === r
                  ? 'border-[var(--accent)] text-[var(--ink-primary)]'
                  : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Asymmetric Telemetry Band */}
      <section className="border-y border-[var(--border-subtle)] py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-0 items-center">
        <div className="lg:col-span-4 lg:pr-8">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-[44px] font-semibold tracking-[-0.04em] leading-none tabular-nums text-[var(--ink-primary)]">
              {rate}%
            </span>
            <span className="text-xs text-[var(--ink-muted)] tabular-nums">
              {stats.completedTasks} of {total} done
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full bg-[var(--bg-shell)] rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] rounded-full transition-all duration-300"
              style={{ width: `${rate}%` }}
            />
          </div>
          <p className="text-xs text-[var(--ink-secondary)] mt-2">Workspace completion rate</p>
        </div>

        <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-y-5 lg:border-l lg:border-[var(--border-subtle)] lg:pl-8">
          <div className="pr-4">
            <p className="text-xs text-[var(--ink-muted)]">Open tasks</p>
            <p className="text-[28px] font-semibold tracking-[-0.03em] tabular-nums text-[var(--ink-primary)] mt-1">
              {stats.pendingTasks}
            </p>
            {(stats.overdueCount || 0) > 0 && (
              <p className="text-xs text-[var(--danger)] inline-flex items-center gap-1 mt-1 tabular-nums">
                <AlertCircle className="w-3 h-3" aria-hidden="true" />
                {stats.overdueCount} overdue
              </p>
            )}
          </div>
          <div className="sm:border-l sm:border-[var(--border-subtle)] sm:pl-6 pr-4">
            <p className="text-xs text-[var(--ink-muted)]">Completed</p>
            <p className="text-[28px] font-semibold tracking-[-0.03em] tabular-nums text-[var(--ink-primary)] mt-1">
              {stats.completedTasks}
            </p>
          </div>
          <div className="sm:border-l sm:border-[var(--border-subtle)] sm:pl-6 pr-4">
            <p className="text-xs text-[var(--ink-muted)]">Projects</p>
            <p className="text-[28px] font-semibold tracking-[-0.03em] tabular-nums text-[var(--ink-primary)] mt-1">
              {stats.totalProjects}
            </p>
          </div>
          <div className="sm:border-l sm:border-[var(--border-subtle)] sm:pl-6">
            <p className="text-xs text-[var(--ink-muted)]">Checklists</p>
            <p className="text-[28px] font-semibold tracking-[-0.03em] tabular-nums text-[var(--ink-primary)] mt-1">
              {subtaskPct}%
            </p>
            <p className="text-xs text-[var(--ink-muted)] tabular-nums mt-1">
              {subtaskStats.completed}/{subtaskStats.total} items
            </p>
          </div>
        </div>
      </section>

      {/* Throughput Bar Chart */}
      <section className="sheet p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
            Task throughput ({range})
          </h2>
          <div className="flex items-center gap-4 text-xs text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: barCompleted }} />
              Completed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: barCreated }} />
              Created
            </span>
          </div>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="name" stroke={tickColor} fontSize={11} tickLine={false} axisLine={false} />
              <YAxis
                stroke={tickColor}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="completed" name="Completed" fill={barCompleted} radius={[3, 3, 0, 0]} />
              <Bar dataKey="created" name="Created" fill={barCreated} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Status Donut & Priority Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="sheet p-6">
          <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-[var(--ink-primary)] mb-5">
            Status distribution
          </h2>
          {total === 0 ? (
            <p className="text-xs text-[var(--ink-muted)] py-8 text-center">
              No tasks yet in this workspace.
            </p>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="h-44 w-44 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusPieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={74}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {statusPieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 w-full space-y-3">
                {statusMeta.map((item) => {
                  const count = statusBreakdown[item.key];
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  return (
                    <div key={item.key} className="flex items-center justify-between gap-3 text-[13px]">
                      <span className="inline-flex items-center gap-2 text-[var(--ink-secondary)]">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                          aria-hidden="true"
                        />
                        {item.label}
                      </span>
                      <span className="text-[var(--ink-muted)] tabular-nums text-xs">
                        <strong className="text-[var(--ink-primary)] font-semibold">{count}</strong> ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        <section className="sheet p-6 flex flex-col justify-between gap-6">
          <div>
            <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-[var(--ink-primary)] mb-5">
              Priority mix
            </h2>
            <div className="space-y-4">
              {priorityMeta.map((item) => {
                const entry = priorityBreakdown[item.key];
                const pct = total > 0 ? Math.round((entry.total / total) * 100) : 0;
                return (
                  <div key={item.key}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className={`font-medium ${item.text}`}>{item.label}</span>
                      <span className="text-[var(--ink-muted)] tabular-nums">
                        {entry.open} open / {entry.total} total ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-[var(--bg-shell)] rounded-full overflow-hidden">
                      <div
                        className={`h-full ${item.bar} rounded-full transition-all duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border-subtle)]">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)] font-medium">
                <CheckSquare className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                Subtask checklists
              </span>
              <span className="text-[var(--ink-muted)] tabular-nums">
                {subtaskStats.completed}/{subtaskStats.total} ({subtaskPct}%)
              </span>
            </div>
            <div className="h-1.5 bg-[var(--bg-shell)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--accent)] rounded-full transition-all duration-300"
                style={{ width: `${subtaskPct}%` }}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Team Workload & Top Labels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 sheet p-6">
          <div className="flex items-center gap-2 mb-5">
            <Users className="w-4 h-4 text-[var(--ink-muted)]" aria-hidden="true" />
            <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
              Team workload
            </h2>
          </div>

          {memberWorkload.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)] py-6 text-center">No assigned tasks yet.</p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {memberWorkload.map((member) => {
                const donePct =
                  member.assigned > 0 ? Math.round((member.completed / member.assigned) * 100) : 0;
                return (
                  <div key={member.userId} className="py-3 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserAvatar
                          user={{ name: member.name, avatar: member.avatar }}
                          size={24}
                        />
                        <span className="text-[13px] font-medium text-[var(--ink-primary)] truncate">
                          {member.name}
                        </span>
                      </div>
                      <span className="text-xs text-[var(--ink-muted)] tabular-nums shrink-0">
                        {member.completed}/{member.assigned} done
                        {member.inProgress > 0 ? `, ${member.inProgress} active` : ''}
                      </span>
                    </div>
                    <div className="h-1.5 bg-[var(--bg-shell)] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[var(--accent)] rounded-full transition-all duration-300"
                        style={{ width: `${donePct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="sheet p-6">
          <div className="flex items-center gap-2 mb-5">
            <Tag className="w-4 h-4 text-[var(--ink-muted)]" aria-hidden="true" />
            <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
              Top labels
            </h2>
          </div>

          {labelCounts.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)] py-6 text-center">
              Add labels to tasks on any project board to track categories here.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {labelCounts.map((entry) => (
                <span
                  key={entry.label}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border ${getLabelStyle(entry.label)}`}
                >
                  {entry.label}
                  <span className="text-[11px] opacity-75 tabular-nums">{entry.count}</span>
                </span>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
