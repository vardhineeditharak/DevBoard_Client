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
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { useTheme } from '../context/ThemeContext';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { DevBoardLogo } from '../components/DevBoardLogo';
import { CommandPalette } from '../components/CommandPalette';
import { NotificationBell } from '../components/NotificationBell';
import { UserAvatar } from '../components/UserAvatar';
import type { Workspace } from '../types';

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/tasks', label: 'My tasks', icon: CheckCircle2, badge: true },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/workspaces', label: 'Workspaces', icon: Users },
  { to: '/github', label: 'GitHub', icon: GitBranch },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/tasks': 'My tasks',
  '/projects': 'Projects',
  '/workspaces': 'Workspaces',
  '/github': 'GitHub',
  '/analytics': 'Analytics',
  '/settings': 'Settings',
};

export function AppLayout() {
  const { user, logout } = useAuth();
  const { activeWorkspaceId, setActiveWorkspaceId } = useWorkspace();
  const { theme, toggleTheme } = useTheme();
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
    (location.pathname.startsWith('/projects/') ? 'Project board' : 'Workspace');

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
    <div className="flex h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] overflow-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-3 focus:py-1.5 focus:bg-[var(--ink-primary)] focus:text-[var(--ink-inverse)] focus:text-xs focus:font-medium focus:rounded-md"
      >
        Skip to main content
      </a>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-[var(--bg-overlay)] lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Recessed Tonal Sidebar Rail */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[236px] bg-[var(--bg-shell)] border-r border-[var(--border-subtle)] flex flex-col justify-between transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-14 px-4 flex items-center justify-between">
            <DevBoardLogo size="md" />
            <button
              className="lg:hidden p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-3 pb-3 border-b border-[var(--border-subtle)]">
            <label htmlFor="ws-switcher" className="sr-only">
              Active workspace
            </label>
            <select
              id="ws-switcher"
              value={activeWorkspaceId}
              onChange={(e) => setActiveWorkspaceId(e.target.value)}
              disabled={workspaces.length === 0}
              className="w-full input-field px-2.5 py-2 text-[13px] font-medium cursor-pointer"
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

          <nav className="px-2.5 py-3 space-y-0.5" aria-label="Primary">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `relative group flex items-center justify-between px-3 py-2 rounded-md text-[13.5px] font-medium transition-colors duration-100 ${
                      isActive
                        ? 'bg-[var(--bg-active)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(17,19,24,0.06)] dark:shadow-none'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]/55'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span
                          className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[var(--accent)]"
                          aria-hidden="true"
                        />
                      )}
                      <div className="flex items-center gap-2.5">
                        <Icon
                          className={`w-[16px] h-[16px] shrink-0 ${
                            isActive
                              ? 'text-[var(--accent)]'
                              : 'text-[var(--ink-muted)] group-hover:text-[var(--ink-secondary)]'
                          }`}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span>{item.label}</span>
                      </div>
                      {item.badge && pendingCount > 0 && (
                        <span className="text-[11px] tabular-nums text-[var(--ink-muted)] font-medium">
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

        {/* Footer: Theme Toggle + User */}
        <div className="p-3 border-t border-[var(--border-subtle)] space-y-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="btn-press w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]/70 transition-colors"
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            <span className="inline-flex items-center gap-2">
              {theme === 'light' ? (
                <Moon className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
              )}
              {theme === 'light' ? 'Carbon dark' : 'Drafting paper'}
            </span>
            <span className="text-[11px] text-[var(--ink-muted)]">
              {theme === 'light' ? 'Light' : 'Dark'}
            </span>
          </button>

          <div className="flex items-center justify-between px-2 py-1.5 rounded-md">
            <div className="flex items-center gap-2.5 min-w-0">
              <UserAvatar user={user} size={30} animate />
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-[var(--ink-primary)] truncate leading-tight">
                  {user?.name || 'Developer'}
                </p>
                <p className="text-[11px] text-[var(--ink-muted)] truncate leading-tight mt-0.5">
                  {user?.roleTitle || 'Engineer'}
                </p>
              </div>
            </div>
            <button
              onClick={logout}
              title="Sign out"
              aria-label="Sign out"
              className="btn-press p-1.5 text-[var(--ink-muted)] hover:text-[var(--danger)] rounded-md hover:bg-[var(--bg-surface)]"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 px-5 lg:px-9 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              className="lg:hidden p-1.5 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] rounded-md hover:bg-[var(--bg-hover)]"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-[13px] min-w-0">
              <span className="text-[var(--ink-muted)] truncate hidden sm:inline">
                {activeWorkspace?.name || 'Workspace'}
              </span>
              <span className="text-[var(--border-strong)] hidden sm:inline">/</span>
              <span className="font-medium text-[var(--ink-primary)] truncate">{routeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="btn-secondary inline-flex items-center justify-between gap-4 px-3 py-1.5 text-[13px] text-[var(--ink-muted)] w-36 sm:w-60 lg:w-68"
              title="Search or jump (Ctrl+K)"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate font-normal">Search…</span>
              </span>
              <kbd className="hidden sm:inline-block text-[10px] font-mono text-[var(--ink-muted)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] rounded px-1.5 py-0.5">
                Ctrl K
              </kbd>
            </button>
            <NotificationBell />
          </div>
        </header>

        <main id="main-content" className="flex-1 overflow-y-auto px-5 py-7 lg:px-10 lg:py-9">
          <Outlet />
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
