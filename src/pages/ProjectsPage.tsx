import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Star, GitFork, FolderKanban, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import { useWorkspace } from '../context/WorkspaceContext';
import type { Project, Workspace } from '../types';

export function ProjectsPage() {
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useWorkspace();
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [workspaceId, setWorkspaceId] = useState('');
  const [status, setStatus] = useState<'planning' | 'active'>('active');

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) setSearch(q);
  }, [searchParams]);

  useEffect(() => {
    if (!showModal) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setShowModal(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showModal]);

  const { data: workspaces = [] } = useQuery<Workspace[]>({
    queryKey: ['workspaces'],
    queryFn: async () => {
      const { data } = await api.get('/workspaces');
      return data.data;
    },
  });

  const { data: projects = [], isLoading } = useQuery<Project[]>({
    queryKey: ['projects', statusFilter, search, activeWorkspaceId],
    enabled: Boolean(activeWorkspaceId),
    queryFn: async () => {
      const { data } = await api.get('/projects', {
        params: {
          status: statusFilter,
          search: search || undefined,
          workspaceId: activeWorkspaceId,
        },
      });
      return data.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const targetWs = workspaceId || activeWorkspaceId || workspaces[0]?._id;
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
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100 tracking-tight">Projects</h1>
          <p className="text-[13px] text-zinc-400 mt-0.5">Track repositories, task queues, and delivery status.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn-press px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-md inline-flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          New project
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          aria-label="Filter projects"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by name or description…"
          className="bg-[#13141A] border border-[#22242D] rounded-md px-3 py-1.5 text-[13px] text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500 w-full sm:w-64"
        />
        <div className="flex items-center gap-0.5 bg-[#13141A] p-0.5 rounded-md border border-[#22242D] overflow-x-auto max-w-full">
          {['all', 'active', 'planning', 'completed'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-2.5 py-1 text-xs font-medium rounded capitalize transition-colors ${
                statusFilter === s ? 'bg-[#22242D] text-zinc-100' : 'text-zinc-500 hover:text-zinc-200'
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
            <div key={i} className="h-40 bg-[#13141A] rounded-lg border border-[#22242D] animate-pulse" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="bg-[#13141A] border border-dashed border-[#2A2D39] rounded-lg p-12 text-center">
          <FolderKanban className="w-8 h-8 text-zinc-600 mx-auto mb-2.5" />
          <p className="text-sm text-zinc-200 font-medium">No matching projects</p>
          <p className="text-xs text-zinc-500 mt-1">Create a new project or adjust your search filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <div
              key={p._id}
              className="bg-[#13141A] border border-[#22242D] hover:border-[#323544] rounded-lg p-4 flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: p.color || '#3B82F6' }}
                    />
                    <div className="min-w-0">
                      <Link
                        to={`/projects/${p._id}`}
                        className="text-sm font-semibold text-zinc-100 hover:text-blue-400 truncate block"
                      >
                        {p.name}
                      </Link>
                      <p className="text-[11px] font-mono text-zinc-500 truncate">
                        {p.repoFullName || 'local'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteMutation.mutate(p._id)}
                    className="btn-press p-1 text-zinc-500 hover:text-rose-400 rounded hover:bg-[#191B22]"
                    title="Delete project"
                    aria-label="Delete project"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                  {p.description || 'No description provided.'}
                </p>
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1 bg-[#22242D] rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: `${p.progress || 0}%` }} />
                  </div>
                  <span className="text-[11px] text-zinc-400 tabular-nums font-medium">{p.progress || 0}%</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-zinc-500 tabular-nums pt-2 border-t border-[#22242D]">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-400" />
                      {p.githubRepo?.stars ?? 0}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <GitFork className="w-3 h-3" />
                      {p.githubRepo?.forks ?? 0}
                    </span>
                  </div>
                  <Link to={`/projects/${p._id}`} className="text-blue-400 hover:text-blue-300 font-medium">
                    Open board
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#13141A] border border-[#22242D] rounded-lg p-5 overscroll-contain">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-zinc-100">New project</h2>
              <button onClick={() => setShowModal(false)} aria-label="Close modal" className="text-zinc-500 hover:text-zinc-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate();
              }}
              className="space-y-3.5"
            >
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="API Gateway"
                  className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Scope, goals, or architecture notes"
                  className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Workspace</label>
                  <select
                    value={workspaceId || workspaces[0]?._id || ''}
                    onChange={(e) => setWorkspaceId(e.target.value)}
                    className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100"
                  >
                    {workspaces.map((w) => (
                      <option key={w._id} value={w._id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'planning' | 'active')}
                    className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100"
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
                  className="px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="btn-press px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-md"
                >
                  Create project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
