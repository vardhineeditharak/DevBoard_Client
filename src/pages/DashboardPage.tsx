import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  GitBranch,
  Star,
  GitFork,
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
      accent: 'text-blue-400',
    },
    {
      label: 'Completed tasks',
      value: stats.completedTasks,
      meta: `${completionRate}% completion`,
      icon: CheckCircle2,
      accent: 'text-emerald-400',
    },
    {
      label: 'Open tasks',
      value: stats.pendingTasks,
      meta: `${upcomingDeadlines.length} with due dates`,
      icon: Clock,
      accent: 'text-amber-400',
    },
    {
      label: 'Synced repos',
      value: stats.githubRepos,
      meta: 'Read-only mirror',
      icon: GitBranch,
      accent: 'text-zinc-300',
    },
  ];

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'github_import':
      case 'github_sync':
        return <GitBranch className="w-3.5 h-3.5 text-zinc-300" />;
      case 'task_completed':
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />;
      case 'comment_added':
        return <MessageSquare className="w-3.5 h-3.5 text-blue-400" />;
      case 'project_created':
        return <PlusCircle className="w-3.5 h-3.5 text-amber-400" />;
      default:
        return <Users className="w-3.5 h-3.5 text-zinc-400" />;
    }
  };

  const priorityPill = (priority: string) => {
    if (priority === 'high') return 'bg-rose-500/10 text-rose-400 border-rose-500/25';
    if (priority === 'medium') return 'bg-amber-500/10 text-amber-400 border-amber-500/25';
    return 'bg-zinc-500/10 text-zinc-300 border-zinc-600/30';
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto space-y-5 animate-pulse">
        <div className="h-8 w-40 bg-[#13141A] rounded" />
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-[#13141A] border border-[#22242D] rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100 tracking-tight">Overview</h1>
          <p className="text-[13px] text-zinc-400 mt-0.5">
            Project velocity, open queue, and repository activity across your workspaces.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/workspaces"
            className="btn-press px-3 py-1.5 bg-[#13141A] hover:bg-[#1B1D24] border border-[#22242D] text-zinc-200 text-xs font-medium rounded-md inline-flex items-center gap-1.5"
          >
            <Shield className="w-3.5 h-3.5 text-blue-400" />
            Roles & accounts
          </Link>
          <Link
            to="/github"
            className="btn-press px-3 py-1.5 bg-[#13141A] hover:bg-[#1B1D24] border border-[#22242D] text-zinc-200 text-xs font-medium rounded-md"
          >
            Import repository
          </Link>
          <Link
            to="/projects"
            className="btn-press px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-md"
          >
            New project
          </Link>
        </div>
      </div>

      {/* Unified KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-px bg-[#22242D] border border-[#22242D] rounded-lg overflow-hidden">
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="bg-[#13141A] p-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-zinc-400 font-medium">{item.label}</p>
                <p className="text-2xl font-semibold text-zinc-100 tabular-nums mt-1 leading-none">
                  {item.value}
                </p>
                <p className="text-[11px] text-zinc-500 mt-2">{item.meta}</p>
              </div>
              <Icon className={`w-4 h-4 mt-0.5 ${item.accent}`} />
            </div>
          );
        })}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 space-y-5">
          {/* Active Projects */}
          <section className="bg-[#13141A] border border-[#22242D] rounded-lg">
            <div className="px-4 py-3 border-b border-[#22242D] flex items-center justify-between">
              <h2 className="text-sm font-medium text-zinc-100">Active projects</h2>
              <Link to="/projects" className="text-xs text-blue-400 hover:text-blue-300 font-medium">
                View all
              </Link>
            </div>

            {recentProjects.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm text-zinc-300">No projects in this workspace</p>
                <p className="text-xs text-zinc-500 mt-1">
                  Create a project or import a public GitHub repository to begin tracking tasks.
                </p>
                <Link
                  to="/projects"
                  className="btn-press inline-block mt-3 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-md"
                >
                  Create project
                </Link>
              </div>
            ) : (
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {recentProjects.map((project) => (
                  <Link
                    key={project._id}
                    to={`/projects/${project._id}`}
                    className="p-3.5 rounded-md border border-[#22242D] bg-[#0E0F13] hover:border-[#323544] transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: project.color || '#3B82F6' }}
                        />
                        <span
                          className={`px-2 py-0.5 text-[11px] font-medium rounded border ${
                            project.status === 'active'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : 'bg-sky-500/10 text-sky-400 border-sky-500/20'
                          }`}
                        >
                          {project.status === 'active' ? 'Active' : 'Planning'}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-zinc-100 truncate">{project.name}</h3>
                      <p className="text-xs text-zinc-500 font-mono truncate mt-0.5">
                        {project.repoFullName || 'local'}
                      </p>
                    </div>

                    <div className="mt-4 space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1 bg-[#22242D] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 rounded-full"
                            style={{ width: `${project.progress || 0}%` }}
                          />
                        </div>
                        <span className="text-[11px] text-zinc-400 tabular-nums font-medium">
                          {project.progress || 0}%
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-zinc-500 tabular-nums pt-1">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex items-center gap-1">
                            <Star className="w-3 h-3 text-amber-400" />
                            {project.githubRepo?.stars
                              ? project.githubRepo.stars >= 1000
                                ? `${(project.githubRepo.stars / 1000).toFixed(1)}k`
                                : project.githubRepo.stars
                              : 0}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <GitFork className="w-3 h-3" />
                            {project.githubRepo?.forks
                              ? project.githubRepo.forks >= 1000
                                ? `${(project.githubRepo.forks / 1000).toFixed(1)}k`
                                : project.githubRepo.forks
                              : 0}
                          </span>
                        </div>
                        <span>{project.taskCount || 0} tasks</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Task Velocity Chart */}
          <section className="bg-[#13141A] border border-[#22242D] rounded-lg p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-sm font-medium text-zinc-100">Task throughput</h2>
                <p className="text-xs text-zinc-500 mt-0.5">Created vs completed tasks over the selected window</p>
              </div>
              <div className="flex items-center gap-1 bg-[#0E0F13] p-0.5 rounded-md border border-[#22242D]">
                {(['7D', '30D', '90D'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setRange(r)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                      range === r ? 'bg-[#22242D] text-zinc-100' : 'text-zinc-500 hover:text-zinc-200'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="fillCompleted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="fillCreated" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E2029" vertical={false} />
                  <XAxis dataKey="name" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0E0F13',
                      borderColor: '#22242D',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name="Completed"
                    stroke="#10B981"
                    strokeWidth={1.75}
                    fillOpacity={1}
                    fill="url(#fillCompleted)"
                  />
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Created"
                    stroke="#3B82F6"
                    strokeWidth={1.75}
                    fillOpacity={1}
                    fill="url(#fillCreated)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-5">
          <section className="bg-[#13141A] border border-[#22242D] rounded-lg">
            <div className="px-4 py-3 border-b border-[#22242D] flex items-center justify-between">
              <h2 className="text-sm font-medium text-zinc-100">Workspace roles</h2>
              <Link to="/workspaces" className="text-xs text-blue-400 hover:text-blue-300 font-medium">
                Manage
              </Link>
            </div>

            {workspaces.length === 0 ? (
              <p className="p-4 text-xs text-zinc-500">No workspaces yet.</p>
            ) : (
              <div className="divide-y divide-[#22242D]">
                {workspaces.slice(0, 4).map((ws) => (
                  <Link
                    key={ws._id}
                    to="/workspaces"
                    className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-[#181A22] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-zinc-200 truncate">{ws.name}</p>
                      <p className="text-[11px] text-zinc-500 tabular-nums">
                        {ws.members.length} {ws.members.length === 1 ? 'member' : 'members'}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 text-[10px] font-medium rounded border capitalize bg-[#0E0F13] border-[#22242D] text-zinc-300 shrink-0">
                      {ws.myRole || 'member'}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="bg-[#13141A] border border-[#22242D] rounded-lg">
            <div className="px-4 py-3 border-b border-[#22242D] flex items-center justify-between">
              <h2 className="text-sm font-medium text-zinc-100">Recent activity</h2>
              <Link to="/analytics" className="text-xs text-blue-400 hover:text-blue-300 font-medium">
                View all
              </Link>
            </div>

            {recentActivity.length === 0 ? (
              <p className="p-4 text-xs text-zinc-500">No recorded events yet.</p>
            ) : (
              <div className="divide-y divide-[#22242D]">
                {recentActivity.slice(0, 5).map((act) => (
                  <div key={act._id} className="px-4 py-3 flex items-start gap-3">
                    <div className="w-6 h-6 rounded bg-[#0E0F13] border border-[#22242D] flex items-center justify-center shrink-0 mt-0.5">
                      {getActivityIcon(act.type)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-zinc-200 leading-relaxed">{act.message}</p>
                      <p className="text-[11px] text-zinc-500 tabular-nums mt-0.5">
                        {new Date(act.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-[#13141A] border border-[#22242D] rounded-lg">
            <div className="px-4 py-3 border-b border-[#22242D] flex items-center justify-between">
              <h2 className="text-sm font-medium text-zinc-100">Upcoming deadlines</h2>
              <Link to="/tasks" className="text-xs text-blue-400 hover:text-blue-300 font-medium">
                View all
              </Link>
            </div>

            {upcomingDeadlines.length === 0 ? (
              <p className="p-4 text-xs text-zinc-500">No scheduled deadlines.</p>
            ) : (
              <div className="divide-y divide-[#22242D]">
                {upcomingDeadlines.map((task) => {
                  const pid = typeof task.projectId === 'object' ? task.projectId._id : task.projectId;
                  return (
                    <Link
                      key={task._id}
                      to={`/projects/${pid}`}
                      className="px-4 py-3 flex items-center justify-between gap-2 hover:bg-[#181A22] transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-medium rounded border capitalize shrink-0 ${priorityPill(
                            task.priority
                          )}`}
                        >
                          {task.priority}
                        </span>
                        <span className="text-xs text-zinc-200 truncate">{task.title}</span>
                      </div>
                      <span className="text-[11px] text-zinc-500 tabular-nums inline-flex items-center gap-1 shrink-0">
                        <Calendar className="w-3 h-3" />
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
