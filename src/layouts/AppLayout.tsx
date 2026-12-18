import React, { useState } from 'react';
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
  Bell,
  Code2,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/tasks', label: 'My Tasks', icon: CheckCircle2, badge: true },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/workspaces', label: 'Workspaces', icon: Users },
  { to: '/github', label: 'GitHub Repositories', icon: GitBranch },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const { data: statsData } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const { data } = await api.get('/dashboard/stats');
      return data.data;
    },
  });

  const pendingCount = statsData?.stats?.pendingTasks ?? 0;

  const initials = (user?.name || 'JD')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/projects?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="flex h-screen bg-[#0B0E14] text-gray-100 overflow-hidden">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0F131C] border-r border-[#1E2536] flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Logo */}
          <div className="h-16 px-5 flex items-center justify-between border-b border-[#1E2536]/60">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#4F46E5] flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <Code2 className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-semibold tracking-tight text-white">DevBoard</span>
            </div>
            <button
              className="lg:hidden text-gray-400 hover:text-white"
              onClick={() => setMobileOpen(false)}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="p-3 space-y-1 mt-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#3B49DF] text-white shadow-sm shadow-indigo-500/20'
                        : 'text-gray-400 hover:text-gray-100 hover:bg-[#151A26]'
                    }`
                  }
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && pendingCount > 0 && (
                    <span className="px-2 py-0.5 text-xs rounded-full bg-[#1E2536] text-gray-300 font-medium">
                      {pendingCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Promo Card + User Profile */}
        <div className="p-3 space-y-3">
          <div className="rounded-xl bg-gradient-to-br from-[#161D31] via-[#131829] to-[#1D2242] border border-[#26304D] p-4 relative overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-[#252E4A] flex items-center justify-center mb-3 text-indigo-400">
              <Code2 className="w-4 h-4" />
            </div>
            <p className="text-sm font-semibold text-white">Build. Track. Ship.</p>
            <p className="text-xs text-gray-400 mt-1 leading-relaxed">
              Your developer workspace in one place.
            </p>
          </div>

          <div className="flex items-center justify-between px-2 py-2 rounded-lg border border-[#1E2536] bg-[#131824]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#4F46E5] flex items-center justify-center text-xs font-semibold text-white shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-white truncate">{user?.name || 'John Doe'}</p>
                <p className="text-xs text-gray-400 truncate">{user?.roleTitle || 'Developer'}</p>
              </div>
            </div>
            <button
              onClick={logout}
              title="Log out"
              className="p-1.5 text-gray-400 hover:text-rose-400 rounded-md hover:bg-[#1E2536] transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-16 px-4 lg:px-8 border-b border-[#1E2536] bg-[#0B0E14]/90 backdrop-blur flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              className="lg:hidden p-2 text-gray-400 hover:text-white rounded-lg hover:bg-[#151A26]"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>
            <form onSubmit={handleSearch} className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects, tasks..."
                className="w-full bg-[#151A26] border border-[#1E2536] rounded-lg pl-9 pr-4 py-2 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-[#4F46E5] transition-colors"
              />
            </form>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/tasks')}
              className="relative p-2 rounded-lg text-gray-400 hover:text-white hover:bg-[#151A26] transition-colors"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {pendingCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
              )}
            </button>
            <div className="w-8 h-8 rounded-full bg-[#242C42] border border-[#323D5C] flex items-center justify-center text-xs font-semibold text-gray-200">
              {initials}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
