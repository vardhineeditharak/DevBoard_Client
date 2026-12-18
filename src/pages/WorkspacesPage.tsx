import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, Plus, UserPlus, Trash2, Shield, X, AlertTriangle, UserMinus } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import { getSafeErrorMessage } from '../lib/errors';
import { useWorkspace } from '../context/WorkspaceContext';
import { UserAvatar } from '../components/UserAvatar';
import type { Workspace, WorkspaceRole } from '../types';

type AssignableRole = 'admin' | 'maintainer' | 'developer' | 'viewer';

const ROLE_OPTIONS: Array<{ value: AssignableRole; label: string; summary: string }> = [
  { value: 'admin', label: 'Admin', summary: 'Manage projects, members & roles' },
  { value: 'maintainer', label: 'Maintainer', summary: 'Manage projects, tasks & GitHub sync' },
  { value: 'developer', label: 'Developer', summary: 'Create, edit & move tasks' },
  { value: 'viewer', label: 'Viewer', summary: 'Read-only access' },
];

export function WorkspacesPage() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId, setActiveWorkspaceId } = useWorkspace();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  // Invite / Create Account Modal
  const [memberModalWs, setMemberModalWs] = useState<Workspace | null>(null);
  const [memberMode, setMemberMode] = useState<'invite' | 'create'>('invite');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<AssignableRole>('developer');
  const [newUserName, setNewUserName] = useState('');
  const [newUserRoleTitle, setNewUserRoleTitle] = useState('Developer');
  const [newUserPassword, setNewUserPassword] = useState('');

  // 2-Step Delete Workspace Modal
  const [deleteTarget, setDeleteTarget] = useState<Workspace | null>(null);
  const [deleteStep, setDeleteStep] = useState<1 | 2>(1);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  // 2-Step Remove Member Modal
  const [removeTarget, setRemoveTarget] = useState<{
    wsId: string;
    wsName: string;
    memberId: string;
    memberName: string;
    confirmMatch: string;
  } | null>(null);
  const [removeStep, setRemoveStep] = useState<1 | 2>(1);
  const [removeConfirmText, setRemoveConfirmText] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMemberModalWs(null);
        setDeleteTarget(null);
        setRemoveTarget(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const { data: workspaces = [] } = useQuery<Workspace[]>({
    queryKey: ['workspaces'],
    queryFn: async () => {
      const { data } = await api.get('/workspaces');
      return data.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: () => api.post('/workspaces', { name, description }),
    onSuccess: () => {
      toast.success('Workspace created');
      setName('');
      setDescription('');
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Failed to create workspace')),
  });

  const addMemberMutation = useMutation({
    mutationFn: () =>
      api.post(`/workspaces/${memberModalWs!._id}/members`, {
        email: memberEmail,
        role: memberRole,
      }),
    onSuccess: () => {
      toast.success(`Invited ${memberEmail} as ${memberRole}`);
      setMemberEmail('');
      setMemberRole('developer');
      setMemberModalWs(null);
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
    },
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Failed to invite member')),
  });

  const createMemberMutation = useMutation({
    mutationFn: () =>
      api.post(`/workspaces/${memberModalWs!._id}/create-member`, {
        name: newUserName,
        email: memberEmail,
        password: newUserPassword,
        roleTitle: newUserRoleTitle,
        role: memberRole,
      }),
    onSuccess: () => {
      toast.success(`Created account for ${newUserName} (${memberRole})`);
      setNewUserName('');
      setMemberEmail('');
      setNewUserPassword('');
      setNewUserRoleTitle('Developer');
      setMemberRole('developer');
      setMemberModalWs(null);
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
    },
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Failed to create user account')),
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ wsId, memberId, role }: { wsId: string; memberId: string; role: AssignableRole }) =>
      api.patch(`/workspaces/${wsId}/members/${memberId}`, { role }),
    onSuccess: () => {
      toast.success('Workspace role updated');
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
    },
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Failed to update role')),
  });

  const removeMemberMutation = useMutation({
    mutationFn: ({ wsId, memberId }: { wsId: string; memberId: string }) =>
      api.delete(`/workspaces/${wsId}/members/${memberId}`),
    onSuccess: () => {
      toast.success('Member removed from workspace');
      setRemoveTarget(null);
      setRemoveStep(1);
      setRemoveConfirmText('');
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
    },
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Failed to remove member')),
  });

  const deleteWorkspaceMutation = useMutation({
    mutationFn: (wsId: string) => api.delete(`/workspaces/${wsId}`),
    onSuccess: (_, deletedId) => {
      toast.success('Workspace permanently deleted');
      if (activeWorkspaceId === deletedId) {
        setActiveWorkspaceId('');
      }
      setDeleteTarget(null);
      setDeleteStep(1);
      setDeleteConfirmText('');
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['github-repos'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Failed to delete workspace')),
  });

  const roleBadge = (role: WorkspaceRole | string) => {
    if (role === 'owner') return 'bg-blue-500/10 text-blue-400 border-blue-500/25';
    if (role === 'admin') return 'bg-amber-500/10 text-amber-400 border-amber-500/25';
    if (role === 'maintainer') return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25';
    if (role === 'developer' || role === 'member') return 'bg-sky-500/10 text-sky-400 border-sky-500/25';
    return 'bg-zinc-500/10 text-zinc-400 border-zinc-600/30';
  };

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div>
        <h1 className="text-xl font-semibold text-zinc-100 tracking-tight">Workspaces & Access</h1>
        <p className="text-[13px] text-zinc-400 mt-0.5">
          Manage team spaces, create member accounts, and assign per-workspace roles.
        </p>
      </div>

      {/* Create Workspace */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) createMutation.mutate();
        }}
        className="bg-[#13141A] border border-[#22242D] rounded-lg p-4 flex flex-wrap gap-3 items-end"
      >
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-zinc-300 mb-1">Workspace name</label>
          <input
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Core Platform Team"
            className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-1.5 text-[13px] text-zinc-100 focus:outline-none focus:border-blue-500"
          />
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-zinc-300 mb-1">Description</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional scope"
            className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-1.5 text-[13px] text-zinc-100 focus:outline-none focus:border-blue-500"
          />
        </div>
        <button
          type="submit"
          disabled={createMutation.isPending}
          className="btn-press px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-md inline-flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" /> Create workspace
        </button>
      </form>

      {/* Workspaces Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {workspaces.map((ws) => {
          const canManageMembers = ws.myRole === 'owner' || ws.myRole === 'admin';
          const isOwner = ws.myRole === 'owner';

          return (
            <div key={ws._id} className="bg-[#13141A] border border-[#22242D] rounded-lg p-4 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-md bg-[#191B22] border border-[#22242D] text-blue-400 flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-zinc-100 truncate">{ws.name}</h3>
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-medium rounded border capitalize ${roleBadge(
                          ws.myRole || 'member'
                        )}`}
                      >
                        {ws.myRole || 'member'}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 truncate">{ws.description || 'Engineering workspace'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {canManageMembers && (
                    <button
                      onClick={() => {
                        setMemberModalWs(ws);
                        setMemberMode('invite');
                        setMemberRole('developer');
                      }}
                      className="btn-press px-2.5 py-1 bg-[#191B22] hover:bg-[#22242D] border border-[#22242D] text-xs text-blue-400 rounded-md inline-flex items-center gap-1 font-medium"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Add member
                    </button>
                  )}
                  {isOwner && (
                    <button
                      onClick={() => {
                        setDeleteTarget(ws);
                        setDeleteStep(1);
                        setDeleteConfirmText('');
                      }}
                      className="btn-press p-1.5 text-zinc-500 hover:text-rose-400 rounded-md hover:bg-[#191B22]"
                      title="Delete workspace"
                      aria-label={`Delete ${ws.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Members & Per-Workspace Role Assignment */}
              <div className="pt-3 border-t border-[#22242D] space-y-2">
                <div className="flex items-center justify-between text-[11px] text-zinc-500">
                  <span className="inline-flex items-center gap-1">
                    <Shield className="w-3 h-3" /> Workspace members ({ws.members.length})
                  </span>
                  <span>Role scoped to this workspace</span>
                </div>

                <div className="divide-y divide-[#22242D] border border-[#22242D] rounded-md bg-[#0E0F13]">
                  {ws.members.map((m, idx) => {
                    const memberUser = typeof m.user === 'object' ? m.user : null;
                    const memberId = (memberUser as any)?._id || memberUser?.id || '';
                    return (
                      <div key={memberId || idx} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <UserAvatar user={memberUser} size={24} />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-zinc-200 truncate">
                              {memberUser?.name || 'Member'}
                            </p>
                            <p className="text-[11px] text-zinc-500 truncate">
                              {memberUser?.email || memberUser?.roleTitle || ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {m.role === 'owner' || !canManageMembers ? (
                            <span
                              className={`px-2 py-0.5 text-[10px] font-medium rounded border capitalize ${roleBadge(
                                m.role
                              )}`}
                            >
                              {m.role}
                            </span>
                          ) : (
                            <>
                              <select
                                value={m.role === 'member' ? 'developer' : m.role}
                                onChange={(e) =>
                                  updateRoleMutation.mutate({
                                    wsId: ws._id,
                                    memberId,
                                    role: e.target.value as AssignableRole,
                                  })
                                }
                                aria-label={`Role for ${memberUser?.name || 'member'}`}
                                className="bg-[#09090B] border border-[#22242D] rounded px-2 py-0.5 text-[11px] text-zinc-200"
                              >
                                {ROLE_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                              <button
                                onClick={() => {
                                  setRemoveTarget({
                                    wsId: ws._id,
                                    wsName: ws.name,
                                    memberId,
                                    memberName: memberUser?.name || 'Member',
                                    confirmMatch: memberUser?.email || memberUser?.name || memberId,
                                  });
                                  setRemoveStep(1);
                                  setRemoveConfirmText('');
                                }}
                                className="p-1 text-zinc-500 hover:text-rose-400 rounded hover:bg-[#191B22]"
                                title="Remove member"
                                aria-label={`Remove ${memberUser?.name || 'member'}`}
                              >
                                <UserMinus className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Create Member Modal */}
      {memberModalWs && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#13141A] border border-[#22242D] rounded-lg p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-zinc-100">Add member to {memberModalWs.name}</h2>
                <p className="text-xs text-zinc-500 mt-0.5">Role applies only to this workspace.</p>
              </div>
              <button onClick={() => setMemberModalWs(null)} aria-label="Close modal" className="text-zinc-500 hover:text-zinc-200">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-1 bg-[#0E0F13] p-0.5 rounded-md border border-[#22242D] mb-4">
              <button
                type="button"
                onClick={() => setMemberMode('invite')}
                className={`flex-1 py-1.5 text-xs font-medium rounded transition-colors ${
                  memberMode === 'invite' ? 'bg-[#22242D] text-zinc-100' : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                Invite existing user
              </button>
              <button
                type="button"
                onClick={() => setMemberMode('create')}
                className={`flex-1 py-1.5 text-xs font-medium rounded transition-colors ${
                  memberMode === 'create' ? 'bg-[#22242D] text-zinc-100' : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                Create user account
              </button>
            </div>

            {memberMode === 'invite' ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addMemberMutation.mutate();
                }}
                className="space-y-3.5"
              >
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">User email</label>
                  <input
                    type="email"
                    required
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    placeholder="teammate@company.com"
                    className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Workspace role</label>
                  <select
                    value={memberRole}
                    onChange={(e) => setMemberRole(e.target.value as AssignableRole)}
                    className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100"
                  >
                    {ROLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label} — {opt.summary}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setMemberModalWs(null)}
                    className="px-3 py-1.5 text-xs text-zinc-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={addMemberMutation.isPending}
                    className="btn-press px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-md"
                  >
                    {addMemberMutation.isPending ? 'Inviting…' : 'Invite member'}
                  </button>
                </div>
              </form>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createMemberMutation.mutate();
                }}
                className="space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">Full name</label>
                    <input
                      required
                      minLength={2}
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">Job title</label>
                    <input
                      value={newUserRoleTitle}
                      onChange={(e) => setNewUserRoleTitle(e.target.value)}
                      placeholder="Backend Engineer"
                      className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    placeholder="alex@company.com"
                    className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">Temporary password</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={newUserPassword}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      placeholder="8+ characters"
                      className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">Workspace role</label>
                    <select
                      value={memberRole}
                      onChange={(e) => setMemberRole(e.target.value as AssignableRole)}
                      className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-2.5 py-2 text-[13px] text-zinc-100"
                    >
                      {ROLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setMemberModalWs(null)}
                    className="px-3 py-1.5 text-xs text-zinc-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createMemberMutation.isPending}
                    className="btn-press px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-md"
                  >
                    {createMemberMutation.isPending ? 'Creating…' : 'Create & assign role'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* 2-Step Workspace Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#13141A] border border-rose-500/30 rounded-lg p-5">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-400">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-zinc-100">Delete workspace</h2>
                  <p className="text-[11px] text-zinc-500">Step {deleteStep} of 2</p>
                </div>
              </div>
              <button onClick={() => setDeleteTarget(null)} aria-label="Close modal" className="text-zinc-500 hover:text-zinc-200">
                <X className="w-4 h-4" />
              </button>
            </div>

            {deleteStep === 1 ? (
              <div className="space-y-4">
                <p className="text-xs text-zinc-300 leading-relaxed">
                  You are about to delete <strong className="text-white">{deleteTarget.name}</strong>. This will
                  permanently remove all projects, tasks, comments, activity history, and synced GitHub mirrors in this
                  workspace.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(null)}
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
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (deleteConfirmText === deleteTarget.name) {
                    deleteWorkspaceMutation.mutate(deleteTarget._id);
                  }
                }}
                className="space-y-3.5"
              >
                <p className="text-xs text-zinc-300">
                  Type <span className="font-mono text-rose-300 select-all">{deleteTarget.name}</span> to confirm
                  permanent deletion:
                </p>
                <input
                  autoFocus
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder={deleteTarget.name}
                  className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100 focus:outline-none focus:border-rose-500"
                />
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
                      onClick={() => setDeleteTarget(null)}
                      className="px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={deleteConfirmText !== deleteTarget.name || deleteWorkspaceMutation.isPending}
                      className="btn-press px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-medium rounded-md"
                    >
                      {deleteWorkspaceMutation.isPending ? 'Deleting…' : 'Permanently delete'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* 2-Step Member Removal Confirmation Modal */}
      {removeTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#13141A] border border-rose-500/30 rounded-lg p-5">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-400">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-zinc-100">Remove member</h2>
                  <p className="text-[11px] text-zinc-500">Step {removeStep} of 2</p>
                </div>
              </div>
              <button onClick={() => setRemoveTarget(null)} aria-label="Close modal" className="text-zinc-500 hover:text-zinc-200">
                <X className="w-4 h-4" />
              </button>
            </div>

            {removeStep === 1 ? (
              <div className="space-y-4">
                <p className="text-xs text-zinc-300 leading-relaxed">
                  You are about to remove <strong className="text-white">{removeTarget.memberName}</strong> from{' '}
                  <strong className="text-white">{removeTarget.wsName}</strong>. They will immediately lose access to all
                  projects, tasks, and synced repositories in this workspace.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setRemoveTarget(null)}
                    className="px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setRemoveStep(2)}
                    className="btn-press px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium rounded-md"
                  >
                    Continue
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (removeConfirmText === removeTarget.confirmMatch) {
                    removeMemberMutation.mutate({
                      wsId: removeTarget.wsId,
                      memberId: removeTarget.memberId,
                    });
                  }
                }}
                className="space-y-3.5"
              >
                <p className="text-xs text-zinc-300">
                  Type <span className="font-mono text-rose-300 select-all">{removeTarget.confirmMatch}</span> to
                  confirm removal:
                </p>
                <input
                  autoFocus
                  value={removeConfirmText}
                  onChange={(e) => setRemoveConfirmText(e.target.value)}
                  placeholder={removeTarget.confirmMatch}
                  className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100 focus:outline-none focus:border-rose-500"
                />
                <div className="flex justify-between items-center pt-1">
                  <button
                    type="button"
                    onClick={() => setRemoveStep(1)}
                    className="text-xs text-zinc-400 hover:text-zinc-200"
                  >
                    Back
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setRemoveTarget(null)}
                      className="px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={removeConfirmText !== removeTarget.confirmMatch || removeMemberMutation.isPending}
                      className="btn-press px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-medium rounded-md"
                    >
                      {removeMemberMutation.isPending ? 'Removing…' : 'Remove member'}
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
