import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  LayoutDashboard,
  CheckCircle2,
  FolderKanban,
  Users,
  GitBranch,
  BarChart3,
  Settings,
  ArrowRight,
} from 'lucide-react';
import { api } from '../lib/api';
import { useWorkspace } from '../context/WorkspaceContext';
import type { Project, Task } from '../types';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

interface CommandItem {
  id: string;
  group: 'Navigation' | 'Projects' | 'Tasks';
  label: string;
  hint?: string;
  icon: typeof LayoutDashboard;
  onSelect: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const { activeWorkspaceId } = useWorkspace();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: projects = [] } = useQuery<Project[]>({
    queryKey: ['projects', 'all', '', activeWorkspaceId],
    enabled: open && Boolean(activeWorkspaceId),
    queryFn: async () => {
      const { data } = await api.get('/projects', {
        params: { workspaceId: activeWorkspaceId },
      });
      return data.data;
    },
  });

  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ['tasks', 'all', activeWorkspaceId],
    enabled: open && Boolean(activeWorkspaceId),
    queryFn: async () => {
      const { data } = await api.get('/tasks', {
        params: { workspaceId: activeWorkspaceId },
      });
      return data.data;
    },
  });

  const items = useMemo<CommandItem[]>(() => {
    const nav: CommandItem[] = [
      { id: 'nav-overview', group: 'Navigation', label: 'Overview', hint: 'Dashboard', icon: LayoutDashboard, onSelect: () => navigate('/') },
      { id: 'nav-tasks', group: 'Navigation', label: 'My tasks', hint: 'Queue', icon: CheckCircle2, onSelect: () => navigate('/tasks') },
      { id: 'nav-projects', group: 'Navigation', label: 'Projects', hint: 'Directory', icon: FolderKanban, onSelect: () => navigate('/projects') },
      { id: 'nav-workspaces', group: 'Navigation', label: 'Workspaces', hint: 'Members and roles', icon: Users, onSelect: () => navigate('/workspaces') },
      { id: 'nav-github', group: 'Navigation', label: 'GitHub', hint: 'Import and sync', icon: GitBranch, onSelect: () => navigate('/github') },
      { id: 'nav-analytics', group: 'Navigation', label: 'Analytics', hint: 'Throughput', icon: BarChart3, onSelect: () => navigate('/analytics') },
      { id: 'nav-settings', group: 'Navigation', label: 'Settings', hint: 'Profile', icon: Settings, onSelect: () => navigate('/settings') },
    ];

    const projItems: CommandItem[] = projects.map((p) => ({
      id: `proj-${p._id}`,
      group: 'Projects',
      label: p.name,
      hint: p.repoFullName || `${p.taskCount || 0} tasks`,
      icon: FolderKanban,
      onSelect: () => navigate(`/projects/${p._id}`),
    }));

    const taskItems: CommandItem[] = tasks.slice(0, 14).map((t) => ({
      id: `task-${t._id}`,
      group: 'Tasks',
      label: t.title,
      hint: typeof t.projectId === 'object' ? t.projectId.name : t.status,
      icon: CheckCircle2,
      onSelect: () => {
        const pid = typeof t.projectId === 'object' ? t.projectId._id : t.projectId;
        navigate(`/projects/${pid}`);
      },
    }));

    const all = [...nav, ...projItems, ...taskItems];
    if (!query.trim()) return all.slice(0, 12);
    const q = query.toLowerCase();
    return all
      .filter((item) => item.label.toLowerCase().includes(q) || item.hint?.toLowerCase().includes(q))
      .slice(0, 12);
  }, [projects, tasks, query, navigate]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => (items.length ? (i + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault();
        items[selectedIndex].onSelect();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, items, selectedIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--bg-overlay)] flex items-start justify-center pt-[14vh] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg shadow-[var(--shadow-pop)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border-subtle)]">
          <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            aria-label="Quick jump search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a project, task, or page…"
            className="flex-1 bg-transparent text-sm text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:outline-none"
          />
          <kbd className="text-[10px] font-mono text-[var(--ink-muted)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] rounded px-1.5 py-0.5">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto py-1">
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-[13px] text-[var(--ink-muted)]">
              No matching results
            </p>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    item.onSelect();
                    onClose();
                  }}
                  className={`w-full px-4 py-2 flex items-center justify-between gap-3 text-left ${
                    active ? 'bg-[var(--bg-hover)] text-[var(--ink-primary)]' : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                      }`}
                    />
                    <span className="text-[13px] font-medium truncate">{item.label}</span>
                    {item.hint && (
                      <span className="text-xs text-[var(--ink-muted)] truncate">{item.hint}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-[var(--ink-muted)]">{item.group}</span>
                    {active && <ArrowRight className="w-3 h-3 text-[var(--accent)]" />}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
