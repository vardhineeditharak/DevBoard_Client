import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { DevBoardLogo } from '../components/DevBoardLogo';
import { CommandPalette } from '../components/CommandPalette';
import { NotificationBell } from '../components/NotificationBell';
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

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/tasks': 'My Tasks',
  '/projects': 'Projects',
  '/workspaces': 'Workspaces & Access',
  '/github': 'GitHub',
  '/analytics': 'Analytics',
  '/settings': 'Settings',
};

export function AppLayout() {
  const { user, logout } = useAuth();
  const { activeWorkspaceId, setActiveWorkspaceId } = useWorkspace();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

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
  const activeWorkspace = workspaces.find((w) => w._id === activeWorkspaceId);
  const routeLabel =
    ROUTE_TITLES[location.pathname] ||
    (location.pathname.startsWith('/projects/') ? 'Project Board' : 'Workspace');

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
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="flex h-screen bg-[#0A0A0C] text-[#EDEDEF] overflow-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-3 focus:py-1.5 focus:bg-blue-600 focus:text-white focus:text-xs focus:font-medium focus:rounded-md"
      >
        Skip to main content
      </a>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/75 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0E0E11] border-r border-[#1F1F25] flex flex-col justify-between transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-14 px-5 flex items-center justify-between border-b border-[#1F1F25]">
            <DevBoardLogo size="md" />
            <button
              className="lg:hidden p-1.5 text-zinc-400 hover:text-zinc-100"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Workspace Switcher */}
          <div className="px-3 pt-4 pb-2">
            <label htmlFor="ws-switcher" className="block px-1.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Workspace
            </label>
            <select
              id="ws-switcher"
              value={activeWorkspaceId}
              onChange={(e) => setActiveWorkspaceId(e.target.value)}
              disabled={workspaces.length === 0}
              className="w-full bg-[#121216] border border-[#1F1F25] hover:border-[#2C2C35] rounded-md px-3 py-2 text-[13px] font-medium text-zinc-200 focus:outline-none"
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

          <nav className="px-3 py-2 space-y-1" aria-label="Primary">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors duration-100 ${
                      isActive
                        ? 'bg-[#18181D] text-white'
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-[#141418]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-3">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-blue-400' : 'text-zinc-500 group-hover:text-zinc-300'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{item.label}</span>
                      </div>
                      {item.badge && pendingCount > 0 && (
                        <span className="px-2 py-0.5 text-[11px] tabular-nums rounded-full bg-[#1F1F25] text-zinc-300 font-medium">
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
        <div className="p-3 border-t border-[#1F1F25]">
          <div className="flex items-center justify-between px-2.5 py-2 rounded-md hover:bg-[#141418] transition-colors">
            <div className="flex items-center gap-3 min-w-0">
              <UserAvatar user={user} size={32} animate />
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-zinc-200 truncate">
                  {user?.name || 'Developer'}
                </p>
                <p className="text-xs text-zinc-500 truncate">
                  {user?.roleTitle || 'Engineer'}
                </p>
              </div>
            </div>
            <button
              onClick={logout}
              title="Sign out"
              aria-label="Sign out"
              className="btn-press p-1.5 text-zinc-500 hover:text-rose-400 rounded hover:bg-[#1C1C22]"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 px-4 lg:px-8 border-b border-[#1F1F25] bg-[#0A0A0C] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              className="lg:hidden p-1.5 text-zinc-400 hover:text-zinc-100 rounded-md hover:bg-[#141418]"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-[13px] min-w-0">
              <span className="text-zinc-500 truncate hidden sm:inline">
                {activeWorkspace?.name || 'Workspace'}
              </span>
              <span className="text-zinc-700 hidden sm:inline">/</span>
              <span className="font-medium text-zinc-200 truncate">{routeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="btn-press inline-flex items-center justify-between gap-4 px-3 py-1.5 bg-[#121216] hover:bg-[#18181D] border border-[#1F1F25] rounded-md text-[13px] text-zinc-500 hover:text-zinc-300 w-40 sm:w-64 lg:w-72"
              title="Search or jump (Ctrl+K)"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Search or jump…</span>
              </span>
              <kbd className="hidden sm:inline-block text-[11px] font-mono text-zinc-500 border border-[#272730] rounded px-1.5 py-0.5">
                Ctrl K
              </kbd>
            </button>
            <NotificationBell />
          </div>
        </header>

        <main id="main-content" className="flex-1 overflow-y-auto p-5 lg:p-8">
          <Outlet />
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
