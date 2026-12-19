import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Star, GitFork, FolderKanban, Trash2, X, LayoutGrid, List } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import { getSafeErrorMessage } from '../lib/errors';
import { useWorkspace } from '../context/WorkspaceContext';
import type { Project, Workspace } from '../types';

export function ProjectsPage() {
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useWorkspace();
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [layout, setLayout] = useState<'table' | 'grid'>('table');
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
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Failed to create project')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/projects/${id}`),
    onSuccess: () => {
      toast.success('Project deleted');
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['github-repos'] });
    },
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Failed to delete project')),
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-semibold tracking-[-0.03em] leading-[1.1] text-[var(--ink-primary)]">
            Projects
          </h1>
          <p className="text-[13.5px] text-[var(--ink-muted)] mt-1.5">
            Track project health, task completion, and linked GitHub repositories.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn-primary px-4 py-2 text-[13px] inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          New project
        </button>
      </div>

      {/* Underline Filter Bar + Layout Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-5 overflow-x-auto max-w-full">
          {['all', 'active', 'planning', 'completed'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`pb-3 -mb-[13px] text-[13px] font-medium capitalize border-b-2 whitespace-nowrap transition-colors ${
                statusFilter === s
                  ? 'border-[var(--accent)] text-[var(--ink-primary)]'
                  : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <input
            type="text"
            aria-label="Filter projects"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter projects…"
            className="input-field px-3 py-1.5 text-[13px] flex-1 sm:w-56"
          />
          <div className="flex items-center border border-[var(--border-subtle)] rounded-md bg-[var(--bg-surface)] p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setLayout('table')}
              aria-label="Table view"
              className={`p-1.5 rounded ${
                layout === 'table'
                  ? 'bg-[var(--bg-shell)] text-[var(--ink-primary)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setLayout('grid')}
              aria-label="Grid view"
              className={`p-1.5 rounded ${
                layout === 'grid'
                  ? 'bg-[var(--bg-shell)] text-[var(--ink-primary)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="h-56 sheet animate-pulse" />
      ) : projects.length === 0 ? (
        <div className="sheet border-dashed p-12 text-center">
          <FolderKanban className="w-7 h-7 text-[var(--ink-muted)] mx-auto mb-2.5" strokeWidth={1.5} />
          <p className="text-sm text-[var(--ink-primary)] font-medium">No matching projects</p>
          <p className="text-[13px] text-[var(--ink-muted)] mt-1">
            Create a project or adjust your filter criteria.
          </p>
        </div>
      ) : layout === 'table' ? (
        <div className="sheet overflow-x-auto">
          <table className="w-full min-w-[660px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--ink-muted)]">
                <th className="py-2.5 px-4 font-medium">Project</th>
                <th className="py-2.5 px-3 font-medium">Repository</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-3 font-medium">Progress</th>
                <th className="py-2.5 px-3 font-medium text-right">Stars</th>
                <th className="py-2.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {projects.map((p) => (
                <tr key={p._id} className="hover:bg-[var(--bg-hover)] transition-colors">
                  <td className="py-3.5 px-4">
                    <Link to={`/projects/${p._id}`} className="flex items-start gap-2.5 group">
                      <span
                        className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                        style={{ backgroundColor: p.color || '#0B6E69' }}
                      />
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-medium text-[var(--ink-primary)] group-hover:text-[var(--accent)]">
                          {p.name}
                        </p>
                        <p className="text-xs text-[var(--ink-muted)] line-clamp-1 max-w-xs mt-0.5">
                          {p.description || 'No description'}
                        </p>
                      </div>
                    </Link>
                  </td>
                  <td className="py-3.5 px-3 font-mono text-xs text-[var(--ink-secondary)]">
                    {p.repoFullName || 'local'}
                  </td>
                  <td className="py-3.5 px-3 text-xs capitalize text-[var(--ink-secondary)]">
                    {p.status}
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-2.5 w-32">
                      <div className="flex-1 h-1.5 bg-[var(--bg-shell)] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[var(--accent)] rounded-full"
                          style={{ width: `${p.progress || 0}%` }}
                        />
                      </div>
                      <span className="text-xs text-[var(--ink-secondary)] tabular-nums w-8 text-right">
                        {p.progress || 0}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-right text-xs text-[var(--ink-secondary)] tabular-nums">
                    {p.githubRepo ? p.githubRepo.stars.toLocaleString() : '—'}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        to={`/projects/${p._id}`}
                        className="text-xs font-medium text-[var(--accent)] hover:underline"
                      >
                        Board
                      </Link>
                      <button
                        onClick={() => deleteMutation.mutate(p._id)}
                        className="p-1 text-[var(--ink-muted)] hover:text-[var(--danger)] rounded"
                        title="Delete project"
                        aria-label={`Delete ${p.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <div
              key={p._id}
              className="sheet p-5 flex flex-col justify-between hover:border-[var(--border-strong)] transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: p.color || '#0B6E69' }}
                    />
                    <div className="min-w-0">
                      <Link
                        to={`/projects/${p._id}`}
                        className="text-sm font-semibold text-[var(--ink-primary)] hover:text-[var(--accent)] truncate block"
                      >
                        {p.name}
                      </Link>
                      <p className="text-[11px] font-mono text-[var(--ink-muted)] truncate">
                        {p.repoFullName || 'local'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteMutation.mutate(p._id)}
                    className="p-1 text-[var(--ink-muted)] hover:text-[var(--danger)] rounded"
                    title="Delete project"
                    aria-label="Delete project"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-[12.5px] text-[var(--ink-secondary)] line-clamp-2 leading-relaxed">
                  {p.description || 'No description provided.'}
                </p>
              </div>

              <div className="mt-5 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex-1 h-1.5 bg-[var(--bg-shell)] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[var(--accent)] rounded-full"
                      style={{ width: `${p.progress || 0}%` }}
                    />
                  </div>
                  <span className="text-xs text-[var(--ink-secondary)] tabular-nums font-medium">
                    {p.progress || 0}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] tabular-nums pt-2.5 border-t border-[var(--border-subtle)]">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3 h-3 text-[var(--warn)]" />
                      {p.githubRepo?.stars ?? 0}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <GitFork className="w-3 h-3" />
                      {p.githubRepo?.forks ?? 0}
                    </span>
                  </div>
                  <Link
                    to={`/projects/${p._id}`}
                    className="text-[var(--accent)] hover:underline font-medium"
                  >
                    Open board
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-[var(--bg-overlay)] flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg shadow-[var(--shadow-pop)] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-[var(--ink-primary)]">New project</h2>
              <button
                onClick={() => setShowModal(false)}
                aria-label="Close modal"
                className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-4 h-4" />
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
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                  Name
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="API Gateway"
                  className="input-field w-full px-3 py-2 text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Scope, goals, or architecture notes"
                  className="input-field w-full px-3 py-2 text-[13.5px]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Workspace
                  </label>
                  <select
                    value={workspaceId || workspaces[0]?._id || ''}
                    onChange={(e) => setWorkspaceId(e.target.value)}
                    className="input-field w-full px-3 py-2 text-[13px]"
                  >
                    {workspaces.map((w) => (
                      <option key={w._id} value={w._id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'planning' | 'active')}
                    className="input-field w-full px-3 py-2 text-[13px]"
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
                  className="btn-secondary px-3.5 py-2 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="btn-primary px-4 py-2 text-xs"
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
