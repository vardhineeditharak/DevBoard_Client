import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  User as UserIcon,
  Shield,
  Users,
  AlertTriangle,
  Dices,
  Eye,
  EyeOff,
  CheckCircle2,
  LogOut,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import { getSafeErrorMessage } from '../lib/errors';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { UserAvatar } from '../components/UserAvatar';
import type { Workspace } from '../types';

function randomAvatarSeed() {
  return `dev-${Math.random().toString(36).slice(2, 10)}`;
}

type SettingsTab = 'profile' | 'security' | 'workspaces' | 'danger';

export function SettingsPage() {
  const { user, refreshUser, logout } = useAuth();
  const { activeWorkspaceId, setActiveWorkspaceId } = useWorkspace();
  const navigate = useNavigate();

  const [tab, setTab] = useState<SettingsTab>('profile');

  // Profile state
  const [name, setName] = useState(user?.name || '');
  const [roleTitle, setRoleTitle] = useState(user?.roleTitle || '');
  const [avatarSeed, setAvatarSeed] = useState(user?.avatar || user?.email || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // 2-step Account Delete Modal
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteStep, setDeleteStep] = useState<1 | 2>(1);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteWord, setDeleteWord] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setRoleTitle(user.roleTitle || '');
      setAvatarSeed(user.avatar || user.email || user.name || '');
    }
  }, [user]);

  useEffect(() => {
    if (!deleteOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDeleteOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deleteOpen]);

  const { data: workspaces = [] } = useQuery<Workspace[]>({
    queryKey: ['workspaces'],
    queryFn: async () => {
      const { data } = await api.get('/workspaces');
      return data.data;
    },
  });

  const { data: infraStatus } = useQuery<{
    mounted: boolean;
    basePath: string;
    configured: boolean;
    plugins: string[];
    providers?: { google: boolean; github: boolean };
  }>({
    queryKey: ['auth-infra-status'],
    enabled: tab === 'security',
    queryFn: async () => {
      const { data } = await api.get('/auth/infra-status');
      return data.data;
    },
  });

  const isProfileDirty = useMemo(() => {
    if (!user) return false;
    return (
      name.trim() !== (user.name || '') ||
      roleTitle.trim() !== (user.roleTitle || '') ||
      avatarSeed !== (user.avatar || user.email || user.name || '')
    );
  }, [user, name, roleTitle, avatarSeed]);

  const passwordStrength = useMemo(() => {
    const len = newPassword.length >= 8;
    const upper = /[A-Z]/.test(newPassword);
    const num = /\d/.test(newPassword);
    return {
      len,
      upper,
      num,
      score: Number(len) + Number(upper) + Number(num),
      match: newPassword.length > 0 && newPassword === confirmNewPassword,
    };
  }, [newPassword, confirmNewPassword]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.patch('/auth/me', {
        name: name.trim(),
        roleTitle: roleTitle.trim(),
        avatar: avatarSeed,
      });
      await refreshUser();
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmNewPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setSavingPassword(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      toast.success('Password updated');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Failed to update password'));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteWord !== 'DELETE') return;
    setDeletingAccount(true);
    try {
      await api.delete('/auth/me', { data: { password: deletePassword } });
      toast.success('Account deleted');
      await logout();
      navigate('/login');
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Failed to delete account'));
    } finally {
      setDeletingAccount(false);
    }
  };

  const tabs: Array<{ id: SettingsTab; label: string; icon: typeof UserIcon; danger?: boolean }> = [
    { id: 'profile', label: 'Profile', icon: UserIcon },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'workspaces', label: 'Workspaces', icon: Users },
    { id: 'danger', label: 'Danger zone', icon: AlertTriangle, danger: true },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-[30px] font-semibold tracking-[-0.03em] leading-[1.1] text-[var(--ink-primary)]">
          Settings
        </h1>
        <p className="text-[13.5px] text-[var(--ink-muted)] mt-1.5">
          Account profile, password security, and workspace membership preferences.
        </p>
      </div>

      {/* Underline Tab Nav */}
      <nav className="flex items-center gap-6 border-b border-[var(--border-subtle)] overflow-x-auto">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`pb-3 text-[13px] font-medium inline-flex items-center gap-2 border-b-2 -mb-px whitespace-nowrap transition-colors ${
                active
                  ? item.danger
                    ? 'border-[var(--danger)] text-[var(--danger)]'
                    : 'border-[var(--accent)] text-[var(--ink-primary)]'
                  : item.danger
                  ? 'border-transparent text-[var(--ink-muted)] hover:text-[var(--danger)]'
                  : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Content */}
      <div className="max-w-3xl space-y-5">
        {tab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="sheet divide-y divide-[var(--border-subtle)]">
            <div className="p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <UserAvatar user={user} seed={avatarSeed} size={60} animate />
                <div>
                  <p className="text-[15px] font-semibold text-[var(--ink-primary)]">
                    {name || user?.name}
                  </p>
                  <p className="text-xs text-[var(--ink-muted)] font-mono mt-0.5">{avatarSeed}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAvatarSeed(randomAvatarSeed())}
                className="btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
              >
                <Dices className="w-3.5 h-3.5 text-[var(--accent)]" />
                Randomize avatar
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Full name
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input-field w-full px-3 py-2 text-[13.5px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Job title
                  </label>
                  <input
                    minLength={2}
                    maxLength={80}
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    className="input-field w-full px-3 py-2 text-[13.5px]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-[var(--ink-secondary)]">
                    Email address
                  </label>
                  <span className="text-[11px] text-[var(--ok)] inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Primary email
                  </span>
                </div>
                <input
                  disabled
                  value={user?.email || ''}
                  className="input-field w-full px-3 py-2 text-[13.5px] opacity-65"
                />
              </div>
            </div>

            <div className="px-6 py-3.5 bg-[var(--bg-inset)] flex items-center justify-between rounded-b-lg">
              <span className="text-xs text-[var(--ink-muted)]">
                {isProfileDirty ? 'Unsaved changes' : 'All changes saved'}
              </span>
              <button
                type="submit"
                disabled={savingProfile || !isProfileDirty}
                className="btn-primary px-4 py-1.5 text-xs"
              >
                {savingProfile ? 'Saving…' : 'Save profile'}
              </button>
            </div>
          </form>
        )}

        {tab === 'security' && (
          <div className="space-y-5">
            <form
              onSubmit={handleChangePassword}
              className="sheet divide-y divide-[var(--border-subtle)]"
            >
              <div className="p-6">
                <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                  Change password
                </h2>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Use a strong password of at least 8 characters.
                </p>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Current password
                  </label>
                  <div className="relative">
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="input-field w-full pl-3 pr-9 py-2 text-[13.5px]"
                    />
                    <button
                      type="button"
                      aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                      onClick={() => setShowPasswords((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                    >
                      {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    New password
                  </label>
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="input-field w-full px-3 py-2 text-[13.5px]"
                  />
                  {newPassword.length > 0 && (
                    <div className="mt-2 flex gap-1 h-1">
                      {[1, 2, 3].map((step) => (
                        <div
                          key={step}
                          className={`flex-1 rounded-full ${
                            passwordStrength.score >= step
                              ? passwordStrength.score === 3
                                ? 'bg-[var(--ok)]'
                                : passwordStrength.score === 2
                                ? 'bg-[var(--warn)]'
                                : 'bg-[var(--danger)]'
                              : 'bg-[var(--bg-shell)]'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Confirm new password
                  </label>
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    className="input-field w-full px-3 py-2 text-[13.5px]"
                  />
                  {confirmNewPassword.length > 0 && !passwordStrength.match && (
                    <p className="text-[11px] text-[var(--danger)] mt-1">Passwords do not match</p>
                  )}
                </div>
              </div>

              <div className="px-6 py-3.5 bg-[var(--bg-inset)] flex justify-end rounded-b-lg">
                <button
                  type="submit"
                  disabled={savingPassword || (confirmNewPassword.length > 0 && !passwordStrength.match)}
                  className="btn-primary px-4 py-1.5 text-xs"
                >
                  {savingPassword ? 'Updating…' : 'Update password'}
                </button>
              </div>
            </form>

            <div className="sheet p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Active session</h3>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Signed in via HttpOnly session cookie (HS256 JWT).
                </p>
              </div>
              <button
                type="button"
                onClick={logout}
                className="btn-secondary px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>

            {infraStatus && (
              <div className="sheet p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                      Better Auth Infrastructure
                    </h3>
                    <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                      Plugins mounted at{' '}
                      <span className="font-mono text-[var(--ink-secondary)]">
                        {infraStatus.basePath}
                      </span>
                      : {infraStatus.plugins.join(', ')}.
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 text-xs font-medium rounded border ${
                      infraStatus.configured
                        ? 'bg-[var(--ok-soft)] text-[var(--ok)] border-[var(--ok-border)]'
                        : 'bg-[var(--warn-soft)] text-[var(--warn)] border-[var(--warn-border)]'
                    }`}
                  >
                    {infraStatus.configured ? 'API key configured' : 'Awaiting BETTER_AUTH_API_KEY'}
                  </span>
                </div>
                {infraStatus.providers && (
                  <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-[var(--ink-muted)] mr-1">OAuth providers:</span>
                    <span
                      className={`px-2 py-0.5 rounded border ${
                        infraStatus.providers.google
                          ? 'bg-[var(--ok-soft)] text-[var(--ok)] border-[var(--ok-border)]'
                          : 'bg-[var(--bg-inset)] text-[var(--ink-muted)] border-[var(--border-subtle)]'
                      }`}
                    >
                      Google {infraStatus.providers.google ? 'ready' : 'not set'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border ${
                        infraStatus.providers.github
                          ? 'bg-[var(--ok-soft)] text-[var(--ok)] border-[var(--ok-border)]'
                          : 'bg-[var(--bg-inset)] text-[var(--ink-muted)] border-[var(--border-subtle)]'
                      }`}
                    >
                      GitHub {infraStatus.providers.github ? 'ready' : 'not set'}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'workspaces' && (
          <div className="sheet overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                  Workspace memberships
                </h2>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Roles are scoped separately per workspace.
                </p>
              </div>
              <Link to="/workspaces" className="btn-secondary px-3 py-1.5 text-xs">
                Manage roles
              </Link>
            </div>

            <div className="divide-y divide-[var(--border-subtle)]">
              {workspaces.map((ws) => {
                const isActive = ws._id === activeWorkspaceId;
                return (
                  <div
                    key={ws._id}
                    className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                          {ws.name}
                        </p>
                        {isActive && (
                          <span className="px-1.5 py-0.5 text-[10.5px] font-medium rounded bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/25">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                        {ws.members.length} {ws.members.length === 1 ? 'member' : 'members'}, role:{' '}
                        <span className="capitalize text-[var(--ink-secondary)]">
                          {ws.myRole || 'member'}
                        </span>
                      </p>
                    </div>
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveWorkspaceId(ws._id);
                          toast.success(`Switched to ${ws.name}`);
                        }}
                        className="btn-secondary px-3 py-1 text-xs"
                      >
                        Switch
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'danger' && (
          <div className="sheet border-[var(--danger-border)] p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[var(--danger)]">Delete account</h2>
              <p className="text-xs text-[var(--ink-secondary)] mt-1 max-w-md leading-relaxed">
                Permanently delete your account and all workspaces you own, including their
                projects, tasks, and GitHub mirrors. This cannot be undone.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDeleteOpen(true);
                setDeleteStep(1);
                setDeletePassword('');
                setDeleteWord('');
              }}
              className="btn-danger px-4 py-2 text-xs"
            >
              Delete account
            </button>
          </div>
        )}
      </div>

      {/* 2-Step Account Deletion Modal */}
      {deleteOpen && (
        <div
          className="fixed inset-0 z-50 bg-[var(--bg-overlay)] flex items-center justify-center p-4"
          onClick={() => setDeleteOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--danger-border)] rounded-lg shadow-[var(--shadow-pop)] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-md bg-[var(--danger-soft)] border border-[var(--danger-border)] flex items-center justify-center text-[var(--danger)]">
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[var(--ink-primary)]">Delete account</h2>
                  <p className="text-xs text-[var(--ink-muted)]">Step {deleteStep} of 2</p>
                </div>
              </div>
              <button
                onClick={() => setDeleteOpen(false)}
                aria-label="Close modal"
                className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {deleteStep === 1 ? (
              <div className="space-y-5">
                <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                  Deleting <strong className="text-[var(--ink-primary)]">{user?.email}</strong> will
                  permanently erase your profile and every workspace you own. You will also be
                  removed from shared workspaces.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDeleteOpen(false)}
                    className="btn-secondary px-3.5 py-2 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteStep(2)}
                    className="btn-danger px-4 py-2 text-xs"
                  >
                    Continue
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleDeleteAccount} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Confirm your password
                  </label>
                  <input
                    type="password"
                    required
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="Current password"
                    className="input-field w-full px-3 py-2 text-[13.5px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Type <span className="font-mono text-[var(--danger)]">DELETE</span> to confirm
                  </label>
                  <input
                    required
                    value={deleteWord}
                    onChange={(e) => setDeleteWord(e.target.value)}
                    placeholder="DELETE"
                    className="input-field w-full px-3 py-2 text-[13.5px]"
                  />
                </div>
                <div className="flex justify-between items-center pt-1">
                  <button
                    type="button"
                    onClick={() => setDeleteStep(1)}
                    className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  >
                    Back
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setDeleteOpen(false)}
                      className="btn-secondary px-3.5 py-2 text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={deleteWord !== 'DELETE' || !deletePassword || deletingAccount}
                      className="btn-danger px-4 py-2 text-xs"
                    >
                      {deletingAccount ? 'Deleting…' : 'Permanently delete'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
