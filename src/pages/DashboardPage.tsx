import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  GitBranch,
  Star,
  MessageSquare,
  PlusCircle,
  Users,
  Calendar,
  Shield,
} from 'lucide-react';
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
import type { Activity, Project, Task, Workspace } from '../types';

export function DashboardPage() {
  const [range, setRange] = useState<'7D' | '30D' | '90D'>('7D');
  const { activeWorkspaceId } = useWorkspace();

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

  const stats = data?.stats || { totalProjects: 0, completedTasks: 0, pendingTasks: 0, githubRepos: 0 };
  const recentProjects: Project[] = data?.recentProjects || [];
  const recentActivity: Activity[] = data?.recentActivity || [];
  const upcomingDeadlines: Task[] = data?.upcomingDeadlines || [];
  const chartData = data?.chartData || [];

  const totalTasks = stats.completedTasks + stats.pendingTasks;
  const completionRate = totalTasks > 0 ? Math.round((stats.completedTasks / totalTasks) * 100) : 0;

  const statItems = [
    {
      label: 'Projects',
      value: stats.totalProjects,
      meta: `${recentProjects.filter((p) => p.status === 'active').length} active`,
      icon: FolderKanban,
      accent: 'text-zinc-400',
    },
    {
      label: 'Completed',
      value: stats.completedTasks,
      meta: `${completionRate}% of total`,
      icon: CheckCircle2,
      accent: 'text-emerald-400/90',
    },
    {
      label: 'Open tasks',
      value: stats.pendingTasks,
      meta: `${upcomingDeadlines.length} scheduled`,
      icon: Clock,
      accent: 'text-amber-400/90',
    },
    {
      label: 'Synced repos',
      value: stats.githubRepos,
      meta: 'GitHub mirror',
      icon: GitBranch,
      accent: 'text-blue-400/90',
    },
  ];

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'github_import':
      case 'github_sync':
        return <GitBranch className="w-3 h-3 text-zinc-400" />;
      case 'task_completed':
        return <CheckCircle2 className="w-3 h-3 text-emerald-400/90" />;
      case 'comment_added':
        return <MessageSquare className="w-3 h-3 text-blue-400/90" />;
      case 'project_created':
        return <PlusCircle className="w-3 h-3 text-amber-400/90" />;
      default:
        return <Users className="w-3 h-3 text-zinc-400" />;
    }
  };

  const priorityDot = (priority: string) => {
    if (priority === 'high') return 'bg-rose-400';
    if (priority === 'medium') return 'bg-amber-400';
    return 'bg-zinc-500';
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto space-y-4 animate-pulse">
        <div className="h-7 w-32 bg-[#121216] rounded" />
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-px bg-[#1F1F25] border border-[#1F1F25] rounded-lg overflow-hidden">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 bg-[#121216]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-white tracking-[-0.02em]">Overview</h1>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/workspaces"
            className="btn-press px-3.5 py-2 bg-[#121216] hover:bg-[#18181D] border border-[#1F1F25] text-zinc-200 text-[13px] font-medium rounded-md inline-flex items-center gap-2"
          >
            <Shield className="w-4 h-4 text-zinc-400" aria-hidden="true" />
            Roles
          </Link>
          <Link
            to="/github"
            className="btn-press px-3.5 py-2 bg-[#121216] hover:bg-[#18181D] border border-[#1F1F25] text-zinc-200 text-[13px] font-medium rounded-md"
          >
            Import repo
          </Link>
          <Link
            to="/projects"
            className="btn-press px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-[13px] font-medium rounded-md"
          >
            New project
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-px bg-[#1F1F25] border border-[#1F1F25] rounded-xl overflow-hidden">
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="bg-[#121216] p-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-zinc-400 font-medium">{item.label}</p>
                <p className="text-2xl sm:text-3xl font-semibold text-white tabular-nums mt-1.5 leading-none">
                  {item.value}
                </p>
                <p className="text-xs text-zinc-500 mt-2">{item.meta}</p>
              </div>
              <Icon className={`w-5 h-5 mt-0.5 ${item.accent}`} aria-hidden="true" />
            </div>
          );
        })}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          {/* Structured Project List */}
          <section className="bg-[#121216] border border-[#1F1F25] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#1F1F25] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-200">Projects</h2>
              <Link to="/projects" className="text-[13px] text-zinc-400 hover:text-zinc-200">
                View all
              </Link>
            </div>

            {recentProjects.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-xs text-zinc-400">No projects in this workspace yet.</p>
                <Link
                  to="/projects"
                  className="btn-press inline-block mt-2.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-md"
                >
                  Create project
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#1F1F25]">
                {recentProjects.map((project) => (
                  <Link
                    key={project._id}
                    to={`/projects/${project._id}`}
                    className="px-5 py-3.5 hover:bg-[#17171C] transition-colors flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: project.color || '#3B82F6' }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5">
                          <span className="text-sm font-medium text-zinc-100 truncate">
                            {project.name}
                          </span>
                          <span className="text-xs font-mono text-zinc-500 truncate">
                            {project.repoFullName || 'local'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 shrink-0 text-[13px] tabular-nums">
                      <span className="text-xs text-zinc-400 capitalize">
                        {project.status}
                      </span>

                      <div className="hidden sm:flex items-center gap-2.5 w-28">
                        <div className="flex-1 h-1.5 bg-[#1F1F25] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 rounded-full"
                            style={{ width: `${project.progress || 0}%` }}
                          />
                        </div>
                        <span className="text-xs text-zinc-400 w-8 text-right">
                          {project.progress || 0}%
                        </span>
                      </div>

                      {project.githubRepo ? (
                        <span className="inline-flex items-center gap-1 text-xs text-zinc-400 w-16 justify-end">
                          <Star className="w-3.5 h-3.5 text-amber-400/90" aria-hidden="true" />
                          {project.githubRepo.stars >= 1000
                            ? `${(project.githubRepo.stars / 1000).toFixed(1)}k`
                            : project.githubRepo.stars}
                        </span>
                      ) : (
                        <span className="text-xs text-zinc-500 w-16 text-right">
                          {project.taskCount || 0} tasks
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Task Velocity Chart */}
          <section className="bg-[#121216] border border-[#1F1F25] rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-sm font-semibold text-zinc-200">Task throughput</h2>
              <div className="flex items-center gap-1 bg-[#0A0A0C] p-1 rounded-md border border-[#1F1F25]">
                {(['7D', '30D', '90D'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setRange(r)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                      range === r ? 'bg-[#1F1F25] text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="fillCompleted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="fillCreated" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1A1A20" vertical={false} />
                  <XAxis dataKey="name" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0E0E11',
                      borderColor: '#1F1F25',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name="Completed"
                    stroke="#10B981"
                    strokeWidth={1.5}
                    fillOpacity={1}
                    fill="url(#fillCompleted)"
                  />
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Created"
                    stroke="#3B82F6"
                    strokeWidth={1.5}
                    fillOpacity={1}
                    fill="url(#fillCreated)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Right Rail */}
        <div className="space-y-5">
          <section className="bg-[#121216] border border-[#1F1F25] rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#1F1F25] flex items-center justify-between">
              <h2 className="text-xs font-medium text-zinc-300">Workspaces</h2>
              <Link to="/workspaces" className="text-xs text-zinc-400 hover:text-zinc-200">
                Manage
              </Link>
            </div>

            {workspaces.length === 0 ? (
              <p className="p-4 text-xs text-zinc-500">No workspaces yet.</p>
            ) : (
              <div className="divide-y divide-[#1F1F25]">
                {workspaces.slice(0, 4).map((ws) => (
                  <Link
                    key={ws._id}
                    to="/workspaces"
                    className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-[#17171C] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-zinc-200 truncate">{ws.name}</p>
                      <p className="text-[11px] text-zinc-500 tabular-nums">
                        {ws.members.length} {ws.members.length === 1 ? 'member' : 'members'}
                      </p>
                    </div>
                    <span className="text-[11px] capitalize text-zinc-400 shrink-0">
                      {ws.myRole || 'developer'}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="bg-[#121216] border border-[#1F1F25] rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#1F1F25] flex items-center justify-between">
              <h2 className="text-xs font-medium text-zinc-300">Activity</h2>
              <Link to="/analytics" className="text-xs text-zinc-400 hover:text-zinc-200">
                View all
              </Link>
            </div>

            {recentActivity.length === 0 ? (
              <p className="p-4 text-xs text-zinc-500">No activity recorded.</p>
            ) : (
              <div className="divide-y divide-[#1F1F25]">
                {recentActivity.slice(0, 5).map((act) => (
                  <div key={act._id} className="px-4 py-2.5 flex items-start gap-2.5">
                    <div className="w-5 h-5 rounded bg-[#0E0E11] border border-[#1F1F25] flex items-center justify-center shrink-0 mt-0.5">
                      {getActivityIcon(act.type)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-zinc-300 leading-snug">{act.message}</p>
                      <p className="text-[11px] text-zinc-500 tabular-nums mt-0.5">
                        {new Date(act.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-[#121216] border border-[#1F1F25] rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#1F1F25] flex items-center justify-between">
              <h2 className="text-xs font-medium text-zinc-300">Deadlines</h2>
              <Link to="/tasks" className="text-xs text-zinc-400 hover:text-zinc-200">
                View all
              </Link>
            </div>

            {upcomingDeadlines.length === 0 ? (
              <p className="p-4 text-xs text-zinc-500">No scheduled deadlines.</p>
            ) : (
              <div className="divide-y divide-[#1F1F25]">
                {upcomingDeadlines.map((task) => {
                  const pid = typeof task.projectId === 'object' ? task.projectId._id : task.projectId;
                  return (
                    <Link
                      key={task._id}
                      to={`/projects/${pid}`}
                      className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-[#17171C] transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${priorityDot(task.priority)}`} />
                        <span className="text-xs text-zinc-200 truncate">{task.title}</span>
                        {task.assigneeId && typeof task.assigneeId === 'object' && task.assigneeId.name && (
                          <span className="text-[11px] text-zinc-500 truncate shrink-0">
                            · {task.assigneeId.name}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-zinc-500 tabular-nums inline-flex items-center gap-1 shrink-0">
                        <Calendar className="w-3 h-3" aria-hidden="true" />
                        {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
