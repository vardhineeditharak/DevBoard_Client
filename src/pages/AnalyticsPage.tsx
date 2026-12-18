import { useQuery } from '@tanstack/react-query';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { api } from '../lib/api';

export function AnalyticsPage() {
  const { data } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const { data } = await api.get('/dashboard/stats');
      return data.data;
    },
  });

  const stats = data?.stats || { totalProjects: 0, completedTasks: 0, pendingTasks: 0, githubRepos: 0 };
  const chartData = data?.chartData || [];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-white">Analytics</h1>
        <p className="text-sm text-gray-400 mt-0.5">Task velocity and workspace productivity metrics.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#151A26] border border-[#1E2536] rounded-xl p-5">
          <p className="text-xs text-gray-400">Total Projects</p>
          <p className="text-2xl font-bold text-white mt-1">{stats.totalProjects}</p>
        </div>
        <div className="bg-[#151A26] border border-[#1E2536] rounded-xl p-5">
          <p className="text-xs text-gray-400">Completed Tasks</p>
          <p className="text-2xl font-bold text-emerald-400 mt-1">{stats.completedTasks}</p>
        </div>
        <div className="bg-[#151A26] border border-[#1E2536] rounded-xl p-5">
          <p className="text-xs text-gray-400">Pending Tasks</p>
          <p className="text-2xl font-bold text-amber-400 mt-1">{stats.pendingTasks}</p>
        </div>
        <div className="bg-[#151A26] border border-[#1E2536] rounded-xl p-5">
          <p className="text-xs text-gray-400">GitHub Repos</p>
          <p className="text-2xl font-bold text-indigo-400 mt-1">{stats.githubRepos}</p>
        </div>
      </div>

      <div className="bg-[#151A26] border border-[#1E2536] rounded-xl p-6">
        <h2 className="text-base font-semibold text-white mb-4">Weekly Task Throughput</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E2536" vertical={false} />
              <XAxis dataKey="name" stroke="#6B7280" fontSize={12} />
              <YAxis stroke="#6B7280" fontSize={12} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0F131C', borderColor: '#1E2536', borderRadius: '8px' }}
              />
              <Bar dataKey="completed" name="Completed" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="created" name="Created" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
