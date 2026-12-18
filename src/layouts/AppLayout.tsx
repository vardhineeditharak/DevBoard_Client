import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CheckCircle2,
  FolderKanban,
  Users,
  GitBranch,
  BarChart3,
  Settings,
  Search,
  LogOut,
  Menu,
  X,
  Command,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { DevBoardLogo } from '../components/DevBoardLogo';
import { CommandPalette } from '../components/CommandPalette';
import { UserAvatar } from '../components/UserAvatar';
import type { Workspace } from '../types';

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/tasks', label: 'My Tasks', icon: CheckCircle2, badge: true },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/workspaces', label: 'Workspaces', icon: Users },
  { to: '/github', label: 'GitHub', icon: GitBranch },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const { activeWorkspaceId, setActiveWorkspaceId } = useWorkspace();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { data: workspaces = [], isLoading: loadingWorkspaces } = useQuery<Workspace[]>({
    queryKey: ['workspaces'],
    queryFn: async () => {
      const { data } = await api.get('/workspaces');
      return data.data;
    },
  });

  useEffect(() => {
    if (workspaces.length > 0) {
      const exists = workspaces.some((w) => w._id === activeWorkspaceId);
      if (!activeWorkspaceId || !exists) {
        setActiveWorkspaceId(workspaces[0]._id);
      }
    } else if (activeWorkspaceId) {
      setActiveWorkspaceId('');
    }
  }, [workspaces, activeWorkspaceId, setActiveWorkspaceId]);

  const { data: statsData } = useQuery({
    queryKey: ['dashboard-stats', '7D', activeWorkspaceId],
    enabled: Boolean(activeWorkspaceId),
    queryFn: async () => {
      const { data } = await api.get('/dashboard/stats', {
        params: { range: '7D', workspaceId: activeWorkspaceId },
      });
      return data.data;
    },
  });

  const pendingCount = statsData?.stats?.pendingTasks ?? 0;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/projects?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="flex h-screen bg-[#09090B] text-zinc-100 overflow-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-3 focus:py-1.5 focus:bg-blue-600 focus:text-white focus:text-xs focus:font-medium focus:rounded-md"
      >
        Skip to main content
      </a>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/70 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-[#0E0F13] border-r border-[#22242D] flex flex-col justify-between transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-14 px-4 flex items-center justify-between border-b border-[#22242D]">
            <DevBoardLogo size="sm" />
            <button
              className="lg:hidden p-1 text-zinc-400 hover:text-zinc-100"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Workspace Switcher */}
          <div className="px-2.5 pt-3 pb-1">
            <label htmlFor="ws-switcher" className="sr-only">
              Workspace scope
            </label>
            <select
              id="ws-switcher"
              value={activeWorkspaceId}
              onChange={(e) => setActiveWorkspaceId(e.target.value)}
              disabled={workspaces.length === 0}
              className="w-full bg-[#13141A] border border-[#22242D] hover:border-[#323544] rounded-md px-2.5 py-1.5 text-xs font-medium text-zinc-200 focus:outline-none focus:border-blue-500"
            >
              {loadingWorkspaces ? (
                <option value="">Loading…</option>
              ) : workspaces.length === 0 ? (
                <option value="">No workspaces</option>
              ) : (
                workspaces.map((ws) => (
                  <option key={ws._id} value={ws._id}>
                    {ws.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <nav className="px-2.5 py-2 space-y-0.5" aria-label="Primary">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center justify-between px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors duration-100 ${
                      isActive
                        ? 'bg-[#1B1E28] text-zinc-100'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-[#15171F]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-2.5">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-blue-400' : 'text-zinc-500 group-hover:text-zinc-300'
                          }`}
                        />
                        <span>{item.label}</span>
                      </div>
                      {item.badge && pendingCount > 0 && (
                        <span className="px-1.5 py-0.5 text-[11px] tabular-nums rounded bg-[#222530] text-zinc-300 font-medium">
                          {pendingCount}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* User Footer */}
        <div className="p-2.5 border-t border-[#22242D]">
          <div className="flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-[#15171F] transition-colors">
            <div className="flex items-center gap-2.5 min-w-0">
              <UserAvatar user={user} size={30} animate />
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-zinc-100 truncate">
                  {user?.name || 'Developer'}
                </p>
                <p className="text-[11px] text-zinc-500 truncate">
                  {user?.roleTitle || 'Engineer'}
                </p>
              </div>
            </div>
            <button
              onClick={logout}
              title="Sign out"
              aria-label="Sign out"
              className="btn-press p-1.5 text-zinc-500 hover:text-rose-400 rounded hover:bg-[#1E202B]"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 px-4 lg:px-6 border-b border-[#22242D] bg-[#09090B] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              className="lg:hidden p-1.5 text-zinc-400 hover:text-zinc-100 rounded-md hover:bg-[#15171F]"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <form onSubmit={handleSearch} className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                aria-label="Search projects"
                autoComplete="off"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects…"
                className="w-full bg-[#13141A] border border-[#22242D] rounded-md pl-8 pr-8 py-1.5 text-[13px] text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500/70 transition-colors"
              />
              <kbd className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-zinc-500 border border-[#272A35] rounded px-1">
                /
              </kbd>
            </form>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setPaletteOpen(true)}
              className="btn-press inline-flex items-center gap-2 px-2.5 py-1.5 bg-[#13141A] hover:bg-[#191B22] border border-[#22242D] rounded-md text-xs text-zinc-400 hover:text-zinc-200"
              title="Open command palette (Ctrl+K)"
            >
              <Command className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Quick jump</span>
              <kbd className="hidden sm:inline-block text-[10px] font-mono text-zinc-500 border border-[#272A35] rounded px-1">
                Ctrl K
              </kbd>
            </button>
          </div>
        </header>

        <main id="main-content" className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
