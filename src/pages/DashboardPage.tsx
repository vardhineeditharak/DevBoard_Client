import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Star, GitBranch, CheckCircle2, MessageSquare, PlusCircle, Users, AlertCircle } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../lib/api';
import { useWorkspace } from '../context/WorkspaceContext';
import { useTheme } from '../context/ThemeContext';
import { UserAvatar } from '../components/UserAvatar';
import type { Activity, Project, Task, Workspace } from '../types';

export function DashboardPage() {
  const [range, setRange] = useState<'7D' | '30D' | '90D'>('7D');
  const { activeWorkspaceId } = useWorkspace();
  const { theme } = useTheme();

  const { data: workspaces = [] } = useQuery<Workspace[]>({
    queryKey: ['workspaces'],
    queryFn: async () => {
      const { data } = await api.get('/workspaces');
      return data.data;
    },
  });

  const { data, isLoading } = useQuery({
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
  const recentProjects: Project[] = data?.recentProjects || [];
  const recentActivity: Activity[] = data?.recentActivity || [];
  const upcomingDeadlines: Task[] = data?.upcomingDeadlines || [];
  const chartData = data?.chartData || [];

  const totalTasks = stats.completedTasks + stats.pendingTasks;
  const completionRate = totalTasks > 0 ? Math.round((stats.completedTasks / totalTasks) * 100) : 0;

  const isDark = theme === 'dark';
  const strokeCompleted = isDark ? '#36B5AD' : '#0B6E69';
  const strokeCreated = isDark ? '#8B95A5' : '#434C5C';
  const gridColor = isDark ? '#252930' : '#E5E8EE';
  const tickColor = isDark ? '#76808F' : '#687285';

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'github_import':
      case 'github_sync':
        return <GitBranch className="w-3.5 h-3.5 text-[var(--ink-muted)]" strokeWidth={1.75} />;
      case 'task_completed':
        return <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)]" strokeWidth={1.75} />;
      case 'comment_added':
        return <MessageSquare className="w-3.5 h-3.5 text-[var(--ink-secondary)]" strokeWidth={1.75} />;
      case 'project_created':
        return <PlusCircle className="w-3.5 h-3.5 text-[var(--warn)]" strokeWidth={1.75} />;
      default:
        return <Users className="w-3.5 h-3.5 text-[var(--ink-muted)]" strokeWidth={1.75} />;
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6 animate-pulse">
        <div className="h-9 w-40 bg-[var(--bg-shell)] rounded" />
        <div className="h-24 border-y border-[var(--border-subtle)]" />
        <div className="h-56 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-semibold tracking-[-0.03em] leading-[1.1] text-[var(--ink-primary)]">
            Overview
          </h1>
          <p className="text-[13.5px] text-[var(--ink-muted)] mt-1.5">
            Active work, deadlines, and synced repositories across this workspace.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/github" className="btn-secondary px-3.5 py-2 text-[13px]">
            Import repo
          </Link>
          <Link to="/projects" className="btn-primary px-4 py-2 text-[13px]">
            New project
          </Link>
        </div>
      </div>

      {/* Asymmetric Open-Ledger Telemetry Band */}
      <section
        aria-label="Workspace metrics"
        className="border-y border-[var(--border-subtle)] py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-0 items-center"
      >
        <div className="lg:col-span-4 lg:pr-8">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-[44px] font-semibold tracking-[-0.04em] leading-none tabular-nums text-[var(--ink-primary)]">
              {completionRate}%
            </span>
            <span className="text-xs text-[var(--ink-muted)] tabular-nums">
              {stats.completedTasks} of {totalTasks} tasks done
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full bg-[var(--bg-shell)] rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] rounded-full transition-all duration-300"
              style={{ width: `${completionRate}%` }}
            />
          </div>
          <p className="text-xs text-[var(--ink-secondary)] mt-2">Completion rate</p>
        </div>

        <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-y-5 lg:border-l lg:border-[var(--border-subtle)] lg:pl-8">
          <div className="pr-4">
            <p className="text-xs text-[var(--ink-muted)]">Open tasks</p>
            <p className="text-[28px] font-semibold tracking-[-0.03em] leading-tight tabular-nums text-[var(--ink-primary)] mt-1">
              {stats.pendingTasks}
            </p>
            {(stats.overdueCount || 0) > 0 ? (
              <p className="text-xs text-[var(--danger)] inline-flex items-center gap-1 mt-1 tabular-nums">
                <AlertCircle className="w-3 h-3" aria-hidden="true" />
                {stats.overdueCount} overdue
              </p>
            ) : (
              <p className="text-xs text-[var(--ink-muted)] mt-1">None overdue</p>
            )}
          </div>
          <div className="sm:border-l sm:border-[var(--border-subtle)] sm:pl-6 pr-4">
            <p className="text-xs text-[var(--ink-muted)]">Completed</p>
            <p className="text-[28px] font-semibold tracking-[-0.03em] leading-tight tabular-nums text-[var(--ink-primary)] mt-1">
              {stats.completedTasks}
            </p>
            <p className="text-xs text-[var(--ink-muted)] mt-1">Shipped work</p>
          </div>
          <div className="sm:border-l sm:border-[var(--border-subtle)] sm:pl-6 pr-4">
            <p className="text-xs text-[var(--ink-muted)]">Projects</p>
            <p className="text-[28px] font-semibold tracking-[-0.03em] leading-tight tabular-nums text-[var(--ink-primary)] mt-1">
              {stats.totalProjects}
            </p>
            <p className="text-xs text-[var(--ink-muted)] mt-1 tabular-nums">
              {recentProjects.filter((p) => p.status === 'active').length} active shown
            </p>
          </div>
          <div className="sm:border-l sm:border-[var(--border-subtle)] sm:pl-6">
            <p className="text-xs text-[var(--ink-muted)]">GitHub repos</p>
            <p className="text-[28px] font-semibold tracking-[-0.03em] leading-tight tabular-nums text-[var(--ink-primary)] mt-1">
              {stats.githubRepos}
            </p>
            <p className="text-xs text-[var(--ink-muted)] mt-1">Read-only mirror</p>
          </div>
        </div>
      </section>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-8">
          {/* Active Projects Ledger */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
                Recent projects
              </h2>
              <Link
                to="/projects"
                className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors"
              >
                All projects
              </Link>
            </div>

            <div className="sheet overflow-x-auto">
              {recentProjects.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-[13px] text-[var(--ink-secondary)]">
                    No projects in this workspace yet.
                  </p>
                  <Link to="/projects" className="btn-primary inline-block mt-3 px-3.5 py-1.5 text-xs">
                    Create project
                  </Link>
                </div>
              ) : (
                <table className="w-full min-w-[520px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--ink-muted)]">
                      <th className="py-2.5 px-4 font-medium">Project</th>
                      <th className="py-2.5 px-3 font-medium">Status</th>
                      <th className="py-2.5 px-3 font-medium">Progress</th>
                      <th className="py-2.5 px-4 font-medium text-right">Stars</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {recentProjects.map((project) => (
                      <tr
                        key={project._id}
                        className="hover:bg-[var(--bg-hover)] transition-colors"
                      >
                        <td className="py-3 px-4">
                          <Link
                            to={`/projects/${project._id}`}
                            className="flex items-center gap-2.5 min-w-0 group"
                          >
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: project.color || strokeCompleted }}
                            />
                            <div className="min-w-0">
                              <p className="text-[13.5px] font-medium text-[var(--ink-primary)] group-hover:text-[var(--accent)] truncate">
                                {project.name}
                              </p>
                              <p className="text-[11.5px] font-mono text-[var(--ink-muted)] truncate">
                                {project.repoFullName || 'local'}
                              </p>
                            </div>
                          </Link>
                        </td>
                        <td className="py-3 px-3 text-xs capitalize text-[var(--ink-secondary)]">
                          {project.status}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5 w-32">
                            <div className="flex-1 h-1.5 bg-[var(--bg-shell)] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[var(--accent)] rounded-full"
                                style={{ width: `${project.progress || 0}%` }}
                              />
                            </div>
                            <span className="text-xs text-[var(--ink-secondary)] tabular-nums w-8 text-right">
                              {project.progress || 0}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right text-xs text-[var(--ink-secondary)] tabular-nums">
                          {project.githubRepo ? (
                            <span className="inline-flex items-center justify-end gap-1">
                              <Star className="w-3 h-3 text-[var(--warn)]" aria-hidden="true" />
                              {project.githubRepo.stars >= 1000
                                ? `${(project.githubRepo.stars / 1000).toFixed(1)}k`
                                : project.githubRepo.stars}
                            </span>
                          ) : (
                            <span>{project.taskCount || 0} tasks</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          {/* Throughput Chart directly on sheet */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-4">
                <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
                  Task throughput
                </h2>
                <div className="hidden sm:flex items-center gap-3 text-xs text-[var(--ink-muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: strokeCompleted }}
                    />
                    Completed
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: strokeCreated }}
                    />
                    Created
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3 border-b border-[var(--border-subtle)]">
                {(['7D', '30D', '90D'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setRange(r)}
                    className={`pb-1.5 text-xs font-medium -mb-px border-b-2 transition-colors ${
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

            <div className="sheet p-5">
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="fillCompleted" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={strokeCompleted} stopOpacity={isDark ? 0.22 : 0.14} />
                        <stop offset="95%" stopColor={strokeCompleted} stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="fillCreated" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={strokeCreated} stopOpacity={isDark ? 0.12 : 0.08} />
                        <stop offset="95%" stopColor={strokeCreated} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="name" stroke={tickColor} fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke={tickColor} fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#171A1E' : '#FFFFFF',
                        borderColor: isDark ? '#252930' : '#DDE2E9',
                        color: isDark ? '#EEF0F3' : '#111318',
                        borderRadius: '6px',
                        fontSize: '12px',
                        boxShadow: isDark ? 'none' : '0 6px 18px rgba(17,19,24,0.08)',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="completed"
                      name="Completed"
                      stroke={strokeCompleted}
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#fillCompleted)"
                    />
                    <Area
                      type="monotone"
                      dataKey="created"
                      name="Created"
                      stroke={strokeCreated}
                      strokeWidth={1.5}
                      strokeDasharray="4 3"
                      fillOpacity={1}
                      fill="url(#fillCreated)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
        </div>

        {/* Open Borderless Right Ledger */}
        <aside className="lg:col-span-4 space-y-7 lg:pl-2">
          {/* Deadlines */}
          <section>
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
              <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
                Deadlines
              </h2>
              <Link
                to="/tasks"
                className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                All tasks
              </Link>
            </div>
            {upcomingDeadlines.length === 0 ? (
              <p className="py-4 text-[13px] text-[var(--ink-muted)]">No scheduled deadlines.</p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {upcomingDeadlines.map((task) => {
                  const pid = typeof task.projectId === 'object' ? task.projectId._id : task.projectId;
                  const overdue = task.dueDate && new Date(task.dueDate) < new Date();
                  return (
                    <Link
                      key={task._id}
                      to={`/projects/${pid}`}
                      className="py-3 flex items-start justify-between gap-3 group"
                    >
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-[var(--ink-primary)] group-hover:text-[var(--accent)] truncate">
                          {task.title}
                        </p>
                        {task.assigneeId && typeof task.assigneeId === 'object' && task.assigneeId.name && (
                          <div className="inline-flex items-center gap-1.5 mt-1">
                            <UserAvatar user={task.assigneeId} size={16} />
                            <span className="text-xs text-[var(--ink-muted)] truncate">
                              {task.assigneeId.name}
                            </span>
                          </div>
                        )}
                      </div>
                      <span
                        className={`text-[11.5px] tabular-nums shrink-0 mt-0.5 ${
                          overdue ? 'text-[var(--danger)] font-medium' : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        {task.dueDate
                          ? new Date(task.dueDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })
                          : '—'}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          {/* Activity */}
          <section>
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
              <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
                Recent activity
              </h2>
              <Link
                to="/analytics"
                className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                Analytics
              </Link>
            </div>
            {recentActivity.length === 0 ? (
              <p className="py-4 text-[13px] text-[var(--ink-muted)]">No activity recorded.</p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {recentActivity.slice(0, 5).map((act) => (
                  <div key={act._id} className="py-3 flex items-start gap-2.5">
                    <span className="mt-0.5 shrink-0">{getActivityIcon(act.type)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] text-[var(--ink-secondary)] leading-snug">
                        {act.message}
                      </p>
                      <p className="text-[11px] text-[var(--ink-muted)] tabular-nums mt-0.5">
                        {new Date(act.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Workspaces */}
          <section>
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
              <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-[var(--ink-primary)]">
                Workspaces
              </h2>
              <Link
                to="/workspaces"
                className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                Manage
              </Link>
            </div>
            <div className="divide-y divide-[var(--border-subtle)]">
              {workspaces.slice(0, 4).map((ws) => (
                <Link
                  key={ws._id}
                  to="/workspaces"
                  className="py-2.5 flex items-center justify-between gap-2 group"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[var(--ink-primary)] group-hover:text-[var(--accent)] truncate">
                      {ws.name}
                    </p>
                    <p className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                      {ws.members.length} {ws.members.length === 1 ? 'member' : 'members'}
                    </p>
                  </div>
                  <span className="text-xs capitalize text-[var(--ink-secondary)] shrink-0">
                    {ws.myRole || 'developer'}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
