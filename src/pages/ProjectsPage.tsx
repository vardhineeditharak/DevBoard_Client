import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Star, GitFork, FolderKanban, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import type { Project, Workspace } from '../types';

export function ProjectsPage() {
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [workspaceId, setWorkspaceId] = useState('');
  const [status, setStatus] = useState<'planning' | 'active'>('active');

  const { data: workspaces = [] } = useQuery<Workspace[]>({
    queryKey: ['workspaces'],
    queryFn: async () => {
      const { data } = await api.get('/workspaces');
      return data.data;
    },
  });

  const { data: projects = [], isLoading } = useQuery<Project[]>({
    queryKey: ['projects', statusFilter, search],
    queryFn: async () => {
      const { data } = await api.get('/projects', {
        params: { status: statusFilter, search: search || undefined },
      });
      return data.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const targetWs = workspaceId || workspaces[0]?._id;
      if (!targetWs) throw new Error('Create a workspace first');
      return api.post('/projects', { name, description, workspaceId: targetWs, status });
    },
    onSuccess: () => {
      toast.success('Project created');
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      setShowModal(false);
      setName('');
      setDescription('');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/projects/${id}`),
    onSuccess: () => {
      toast.success('Project deleted');
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['github-repos'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to delete project'),
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Projects</h1>
          <p className="text-sm text-gray-400 mt-0.5">Manage your software projects and Kanban boards.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium rounded-lg flex items-center gap-2 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Project
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter projects..."
          className="bg-[#151A26] border border-[#1E2536] rounded-lg px-3.5 py-2 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-[#4F46E5] w-64"
        />
        <div className="flex items-center gap-1 bg-[#151A26] p-1 rounded-lg border border-[#1E2536]">
          {['all', 'active', 'planning', 'completed'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                statusFilter === s ? 'bg-[#3B49DF] text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 bg-[#151A26] rounded-xl border border-[#1E2536] animate-pulse" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="bg-[#151A26] border border-dashed border-[#1E2536] rounded-xl p-12 text-center">
          <FolderKanban className="w-10 h-10 text-gray-500 mx-auto mb-3" />
          <p className="text-sm text-gray-300 font-medium">No projects found</p>
          <p className="text-xs text-gray-500 mt-1">Create a new project or import one from GitHub.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <div
              key={p._id}
              className="bg-[#151A26] border border-[#1E2536] hover:border-[#3B49DF]/60 rounded-xl p-5 flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold text-white"
                      style={{ backgroundColor: p.color || '#3B82F6' }}
                    >
                      {p.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <Link to={`/projects/${p._id}`} className="text-base font-semibold text-white hover:text-indigo-400">
                        {p.name}
                      </Link>
                      <p className="text-xs text-gray-400">{p.repoFullName || 'Local project'}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteMutation.mutate(p._id)}
                    className="p-1.5 text-gray-500 hover:text-rose-400 rounded-md hover:bg-[#1E2536]"
                    title="Delete project"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-gray-400 line-clamp-2">{p.description || 'No description provided.'}</p>
              </div>

              <div className="mt-5 space-y-3">
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-[#0F131C] rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${p.progress || 0}%` }} />
                  </div>
                  <span className="text-xs text-gray-300 font-medium">{p.progress || 0}%</span>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-400 pt-2 border-t border-[#1E2536]">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-400" />
                      {p.githubRepo?.stars ?? 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <GitFork className="w-3.5 h-3.5" />
                      {p.githubRepo?.forks ?? 0}
                    </span>
                  </div>
                  <Link to={`/projects/${p._id}`} className="text-indigo-400 hover:underline font-medium">
                    Open Board →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Project Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#151A26] border border-[#1E2536] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">Create Project</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Project Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. API Gateway"
                  className="w-full bg-[#0B0E14] border border-[#1E2536] rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="What is this project about?"
                  className="w-full bg-[#0B0E14] border border-[#1E2536] rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Workspace</label>
                  <select
                    value={workspaceId || workspaces[0]?._id || ''}
                    onChange={(e) => setWorkspaceId(e.target.value)}
                    className="w-full bg-[#0B0E14] border border-[#1E2536] rounded-lg px-3 py-2 text-sm text-white"
                  >
                    {workspaces.map((w) => (
                      <option key={w._id} value={w._id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'planning' | 'active')}
                    className="w-full bg-[#0B0E14] border border-[#1E2536] rounded-lg px-3 py-2 text-sm text-white"
                  >
                    <option value="active">Active</option>
                    <option value="planning">Planning</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm text-gray-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-4 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium rounded-lg"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
