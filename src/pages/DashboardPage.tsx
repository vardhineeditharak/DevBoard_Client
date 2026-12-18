import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Folder,
  CheckCircle2,
  Clock,
  GitBranch,
  Star,
  GitFork,
  ArrowRight,
  MessageSquare,
  PlusCircle,
  Users,
  Calendar,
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
import { useAuth } from '../context/AuthContext';
import type { Activity, Project, Task } from '../types';

function Sparkline({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 64 28" className="w-16 h-7 shrink-0" fill="none">
      <path
        d="M2 22 C14 20, 20 12, 32 14 C44 16, 50 6, 62 4"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const [range, setRange] = useState<'7D' | '30D' | '90D'>('7D');

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-stats', range],
    queryFn: async () => {
      const { data } = await api.get('/dashboard/stats', { params: { range } });
      return data.data;
    },
  });

  const firstName = user?.name?.split(' ')[0] || 'Developer';
  const stats = data?.stats || { totalProjects: 0, completedTasks: 0, pendingTasks: 0, githubRepos: 0 };
  const recentProjects: Project[] = data?.recentProjects || [];
  const recentActivity: Activity[] = data?.recentActivity || [];
  const upcomingDeadlines: Task[] = data?.upcomingDeadlines || [];
  const chartData = data?.chartData || [];

  const statCards = [
    {
      label: 'Total Projects',
      value: stats.totalProjects,
      trend: '+1 this week',
      trendColor: 'text-emerald-400',
      icon: Folder,
      iconBg: 'bg-blue-500/15 text-blue-400',
      sparkColor: '#3B82F6',
    },
    {
      label: 'Completed Tasks',
      value: stats.completedTasks,
      trend: '+12%',
      trendColor: 'text-emerald-400',
      icon: CheckCircle2,
      iconBg: 'bg-emerald-500/15 text-emerald-400',
      sparkColor: '#10B981',
    },
    {
      label: 'Pending Tasks',
      value: stats.pendingTasks,
      trend: 'Active queue',
      trendColor: 'text-amber-400',
      icon: Clock,
      iconBg: 'bg-amber-500/15 text-amber-400',
      sparkColor: '#F59E0B',
    },
    {
      label: 'GitHub Repos',
      value: stats.githubRepos,
      trend: 'Synced',
      trendColor: 'text-indigo-400',
      icon: GitBranch,
      iconBg: 'bg-indigo-500/15 text-indigo-400',
      sparkColor: '#8B5CF6',
    },
  ];

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'github_import':
      case 'github_sync':
        return <GitBranch className="w-3.5 h-3.5 text-indigo-400" />;
      case 'task_completed':
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />;
      case 'comment_added':
        return <MessageSquare className="w-3.5 h-3.5 text-blue-400" />;
      case 'project_created':
        return <PlusCircle className="w-3.5 h-3.5 text-amber-400" />;
      default:
        return <Users className="w-3.5 h-3.5 text-purple-400" />;
    }
  };

  const priorityBadge = (priority: string) => {
    if (priority === 'high') return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    if (priority === 'medium') return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    return 'bg-blue-500/15 text-blue-400 border-blue-500/30';
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-12 w-64 bg-[#151A26] rounded-lg" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-[#151A26] rounded-xl border border-[#1E2536]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
          Good morning, {firstName}!
        </h1>
        <p className="text-sm text-gray-400 mt-1">
          Here's what's happening with your projects today.
        </p>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-[#151A26] border border-[#1E2536] rounded-xl p-5 flex items-center justify-between hover:border-[#2C3650] transition-colors"
            >
              <div className="flex items-start gap-3.5">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${card.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white leading-none">{card.value}</p>
                  <p className="text-xs text-gray-400 mt-1.5">{card.label}</p>
                  <p className={`text-xs font-medium mt-1 ${card.trendColor}`}>{card.trend}</p>
                </div>
              </div>
              <Sparkline color={card.sparkColor} />
            </div>
          );
        })}
      </div>

      {/* Main Grid: Left (Projects + Chart) & Right (Activity + Deadlines) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          {/* Your Projects */}
          <section className="bg-[#151A26] border border-[#1E2536] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white">Your Projects</h2>
              <Link
                to="/projects"
                className="text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
              >
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentProjects.length === 0 ? (
              <div className="text-center py-8 border border-dashed border-[#1E2536] rounded-lg">
                <p className="text-sm text-gray-400">No projects yet.</p>
                <Link
                  to="/projects"
                  className="inline-block mt-2 text-xs font-medium text-indigo-400 hover:underline"
                >
                  Create your first project
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {recentProjects.map((project) => (
                  <Link
                    key={project._id}
                    to={`/projects/${project._id}`}
                    className="bg-[#0F131C] border border-[#1E2536] hover:border-[#3B49DF]/60 rounded-xl p-4 flex flex-col justify-between transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold text-white"
                          style={{ backgroundColor: project.color || '#3B82F6' }}
                        >
                          {project.name.slice(0, 2).toUpperCase()}
                        </div>
                        <span
                          className={`px-2 py-0.5 text-[11px] font-medium rounded-full ${
                            project.status === 'active'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-blue-500/15 text-blue-400'
                          }`}
                        >
                          {project.status === 'active' ? 'Active' : 'Planning'}
                        </span>
                      </div>

                      <h3 className="text-sm font-semibold text-white truncate">{project.name}</h3>
                      <p className="text-xs text-gray-400 truncate mt-0.5">
                        {project.repoFullName || 'Local project'}
                      </p>
                    </div>

                    <div className="mt-4 space-y-2.5">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-[#1E2536] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full bg-indigo-500"
                            style={{ width: `${project.progress || 0}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-300 font-medium">
                          {project.progress || 0}%
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-gray-400 pt-1 border-t border-[#1E2536]/60">
                        <div className="flex items-center gap-2.5">
                          <span className="flex items-center gap-1">
                            <Star className="w-3 h-3 text-amber-400" />
                            {project.githubRepo?.stars
                              ? project.githubRepo.stars >= 1000
                                ? `${(project.githubRepo.stars / 1000).toFixed(1)}k`
                                : project.githubRepo.stars
                              : 0}
                          </span>
                          <span className="flex items-center gap-1">
                            <GitFork className="w-3 h-3 text-gray-400" />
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

          {/* Development Progress Chart */}
          <section className="bg-[#151A26] border border-[#1E2536] rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-semibold text-white">Development Progress</h2>
              <div className="flex items-center gap-1 bg-[#0F131C] p-1 rounded-lg border border-[#1E2536]">
                {(['7D', '30D', '90D'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setRange(r)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                      range === r ? 'bg-[#3B49DF] text-white' : 'text-gray-400 hover:text-white'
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
                    <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E2536" vertical={false} />
                  <XAxis dataKey="name" stroke="#6B7280" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#6B7280" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F131C',
                      borderColor: '#1E2536',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name="Tasks Completed"
                    stroke="#3B82F6"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorCompleted)"
                  />
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Tasks Created"
                    stroke="#8B5CF6"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorCreated)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Right Column: Recent Activity + Upcoming Deadlines */}
        <div className="space-y-6">
          <section className="bg-[#151A26] border border-[#1E2536] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white">Recent Activity</h2>
              <Link to="/analytics" className="text-xs font-medium text-indigo-400 hover:text-indigo-300">
                View all →
              </Link>
            </div>

            {recentActivity.length === 0 ? (
              <p className="text-xs text-gray-400 py-4">No recent activity yet.</p>
            ) : (
              <div className="space-y-3.5">
                {recentActivity.slice(0, 5).map((act) => (
                  <div key={act._id} className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-full bg-[#0F131C] border border-[#1E2536] flex items-center justify-center shrink-0 mt-0.5">
                      {getActivityIcon(act.type)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-gray-200 leading-relaxed">{act.message}</p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        {new Date(act.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-[#151A26] border border-[#1E2536] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white">Upcoming Deadlines</h2>
              <Link to="/tasks" className="text-xs font-medium text-indigo-400 hover:text-indigo-300">
                View all →
              </Link>
            </div>

            {upcomingDeadlines.length === 0 ? (
              <p className="text-xs text-gray-400 py-4">No upcoming deadlines.</p>
            ) : (
              <div className="space-y-3">
                {upcomingDeadlines.map((task) => (
                  <div
                    key={task._id}
                    className="flex items-center justify-between gap-2 py-2 border-b border-[#1E2536]/60 last:border-0"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`px-2 py-0.5 text-[11px] font-medium rounded-full border capitalize shrink-0 ${priorityBadge(
                          task.priority
                        )}`}
                      >
                        {task.priority}
                      </span>
                      <span className="text-xs text-gray-200 truncate">{task.title}</span>
                    </div>
                    <span className="text-[11px] text-gray-400 flex items-center gap-1 shrink-0">
                      <Calendar className="w-3 h-3" />
                      {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
