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
      await api.patch('/auth/me', { name: name.trim(), roleTitle: roleTitle.trim(), avatar: avatarSeed });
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
    { id: 'danger', label: 'Danger Zone', icon: AlertTriangle, danger: true },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-xl font-semibold text-zinc-100 tracking-tight">Settings</h1>
        <p className="text-[13px] text-zinc-400 mt-0.5">
          Manage your developer profile, account security, and workspace memberships.
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-6 items-start">
        {/* Settings Sidebar Nav */}
        <nav className="w-full md:w-52 flex md:flex-col gap-1 overflow-x-auto pb-1 md:pb-0 shrink-0">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`px-3 py-2 rounded-md text-xs font-medium inline-flex items-center gap-2.5 whitespace-nowrap transition-colors text-left ${
                  active
                    ? item.danger
                      ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      : 'bg-[#1B1E28] text-zinc-100 border border-[#2A2D39]'
                    : item.danger
                    ? 'text-zinc-400 hover:text-rose-400 hover:bg-[#15171F]'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-[#15171F]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Tab Content */}
        <div className="flex-1 w-full min-w-0 space-y-5">
          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="bg-[#13141A] border border-[#22242D] rounded-lg divide-y divide-[#22242D]">
              <div className="p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <UserAvatar user={user} seed={avatarSeed} size={64} animate />
                  <div>
                    <p className="text-sm font-semibold text-zinc-100">{name || user?.name}</p>
                    <p className="text-xs text-zinc-500 font-mono mt-0.5">Avatar seed: {avatarSeed}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAvatarSeed(randomAvatarSeed())}
                  className="btn-press px-3 py-1.5 bg-[#191B22] hover:bg-[#22242D] border border-[#22242D] text-zinc-200 text-xs font-medium rounded-md inline-flex items-center gap-1.5"
                >
                  <Dices className="w-3.5 h-3.5 text-blue-400" />
                  Randomize avatar
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">Full name</label>
                    <input
                      required
                      minLength={2}
                      maxLength={80}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">Job title / Role</label>
                    <input
                      minLength={2}
                      maxLength={80}
                      value={roleTitle}
                      onChange={(e) => setRoleTitle(e.target.value)}
                      className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-zinc-300">Email address</label>
                    <span className="text-[11px] text-emerald-400 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Primary account email
                    </span>
                  </div>
                  <input
                    disabled
                    value={user?.email || ''}
                    className="w-full bg-[#0E0F13] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-500"
                  />
                </div>
              </div>

              <div className="px-5 py-3.5 bg-[#0E0F13]/60 flex items-center justify-between rounded-b-lg">
                <span className="text-xs text-zinc-500">
                  {isProfileDirty ? 'You have unsaved changes' : 'All changes saved'}
                </span>
                <button
                  type="submit"
                  disabled={savingProfile || !isProfileDirty}
                  className="btn-press px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-medium rounded-md"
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
                className="bg-[#13141A] border border-[#22242D] rounded-lg divide-y divide-[#22242D]"
              >
                <div className="p-5">
                  <h2 className="text-sm font-semibold text-zinc-100">Change password</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Use a strong password of at least 8 characters.
                  </p>
                </div>

                <div className="p-5 space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">Current password</label>
                    <div className="relative">
                      <input
                        type={showPasswords ? 'text' : 'password'}
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full bg-[#09090B] border border-[#22242D] rounded-md pl-3 pr-9 py-2 text-[13px] text-zinc-100 focus:outline-none focus:border-blue-500"
                      />
                      <button
                        type="button"
                        aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                        onClick={() => setShowPasswords((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                      >
                        {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">New password</label>
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100 focus:outline-none focus:border-blue-500"
                    />
                    {newPassword.length > 0 && (
                      <div className="mt-2 flex gap-1 h-1">
                        {[1, 2, 3].map((step) => (
                          <div
                            key={step}
                            className={`flex-1 rounded-full ${
                              passwordStrength.score >= step
                                ? passwordStrength.score === 3
                                  ? 'bg-emerald-500'
                                  : passwordStrength.score === 2
                                  ? 'bg-amber-500'
                                  : 'bg-rose-500'
                                : 'bg-[#22242D]'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">Confirm new password</label>
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100 focus:outline-none focus:border-blue-500"
                    />
                    {confirmNewPassword.length > 0 && !passwordStrength.match && (
                      <p className="text-[11px] text-rose-400 mt-1">Passwords do not match</p>
                    )}
                  </div>
                </div>

                <div className="px-5 py-3.5 bg-[#0E0F13]/60 flex justify-end rounded-b-lg">
                  <button
                    type="submit"
                    disabled={savingPassword || (confirmNewPassword.length > 0 && !passwordStrength.match)}
                    className="btn-press px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-medium rounded-md"
                  >
                    {savingPassword ? 'Updating…' : 'Update password'}
                  </button>
                </div>
              </form>

              <div className="bg-[#13141A] border border-[#22242D] rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100">Active session</h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Authenticated via HttpOnly session cookie (HS256 JWT).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="btn-press px-3.5 py-1.5 bg-[#191B22] hover:bg-[#22242D] border border-[#22242D] text-zinc-200 text-xs font-medium rounded-md inline-flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>
            </div>
          )}

          {tab === 'workspaces' && (
            <div className="bg-[#13141A] border border-[#22242D] rounded-lg">
              <div className="px-5 py-4 border-b border-[#22242D] flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-100">Workspace memberships</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">Your role is scoped per workspace.</p>
                </div>
                <Link
                  to="/workspaces"
                  className="btn-press px-3 py-1.5 bg-[#191B22] hover:bg-[#22242D] border border-[#22242D] text-xs font-medium text-blue-400 rounded-md"
                >
                  Manage roles
                </Link>
              </div>

              <div className="divide-y divide-[#22242D]">
                {workspaces.map((ws) => {
                  const isActive = ws._id === activeWorkspaceId;
                  return (
                    <div key={ws._id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-zinc-100">{ws.name}</p>
                          {isActive && (
                            <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-blue-500/10 text-blue-400 border border-blue-500/25">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                          {ws.members.length} {ws.members.length === 1 ? 'member' : 'members'} · Role:{' '}
                          <span className="capitalize text-zinc-300">{ws.myRole || 'member'}</span>
                        </p>
                      </div>
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveWorkspaceId(ws._id);
                            toast.success(`Switched to ${ws.name}`);
                          }}
                          className="btn-press px-3 py-1 bg-[#191B22] hover:bg-[#22242D] border border-[#22242D] text-xs text-zinc-200 rounded-md"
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
            <div className="bg-[#13141A] border border-rose-500/30 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-rose-400">Delete account</h2>
                <p className="text-xs text-zinc-400 mt-1 max-w-md leading-relaxed">
                  Permanently delete your DevBoard account and all workspaces you own, including their projects, tasks,
                  and GitHub mirrors. This action cannot be undone.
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
                className="btn-press px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium rounded-md"
              >
                Delete account
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2-Step Account Deletion Modal */}
      {deleteOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#13141A] border border-rose-500/30 rounded-lg p-5 overscroll-contain">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-400">
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-zinc-100">Delete account</h2>
                  <p className="text-[11px] text-zinc-500">Step {deleteStep} of 2</p>
                </div>
              </div>
              <button onClick={() => setDeleteOpen(false)} aria-label="Close modal" className="text-zinc-500 hover:text-zinc-200">
                <X className="w-4 h-4" />
              </button>
            </div>

            {deleteStep === 1 ? (
              <div className="space-y-4">
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Deleting <strong className="text-white">{user?.email}</strong> will permanently erase your profile and
                  every workspace you own. You will also be removed from shared workspaces.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDeleteOpen(false)}
                    className="px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteStep(2)}
                    className="btn-press px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium rounded-md"
                  >
                    Continue
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleDeleteAccount} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Confirm your password</label>
                  <input
                    type="password"
                    required
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="Current password"
                    className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100 focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Type <span className="font-mono text-rose-300">DELETE</span> to confirm
                  </label>
                  <input
                    required
                    value={deleteWord}
                    onChange={(e) => setDeleteWord(e.target.value)}
                    placeholder="DELETE"
                    className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100 focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div className="flex justify-between items-center pt-1">
                  <button
                    type="button"
                    onClick={() => setDeleteStep(1)}
                    className="text-xs text-zinc-400 hover:text-zinc-200"
                  >
                    Back
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setDeleteOpen(false)}
                      className="px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={deleteWord !== 'DELETE' || !deletePassword || deletingAccount}
                      className="btn-press px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-medium rounded-md"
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
