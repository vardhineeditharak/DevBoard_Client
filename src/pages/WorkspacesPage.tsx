import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, UserPlus, Trash2, Shield, X, AlertTriangle, UserMinus } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import { getSafeErrorMessage } from '../lib/errors';
import { useWorkspace } from '../context/WorkspaceContext';
import { UserAvatar } from '../components/UserAvatar';
import type { Workspace, WorkspaceRole } from '../types';

type AssignableRole = 'admin' | 'maintainer' | 'developer' | 'viewer';

const ROLE_OPTIONS: Array<{ value: AssignableRole; label: string; summary: string }> = [
  { value: 'admin', label: 'Admin', summary: 'Manage projects, members and roles' },
  { value: 'maintainer', label: 'Maintainer', summary: 'Manage projects, tasks and GitHub sync' },
  { value: 'developer', label: 'Developer', summary: 'Create, edit and move tasks' },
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
      if (activeWorkspaceId === deletedId) setActiveWorkspaceId('');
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
    if (role === 'owner') return 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/25';
    if (role === 'admin') return 'bg-[var(--warn-soft)] text-[var(--warn)] border-[var(--warn-border)]';
    if (role === 'maintainer') return 'bg-[var(--ok-soft)] text-[var(--ok)] border-[var(--ok-border)]';
    return 'bg-[var(--bg-inset)] text-[var(--ink-secondary)] border-[var(--border-subtle)]';
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div>
        <h1 className="text-[30px] font-semibold tracking-[-0.03em] leading-[1.1] text-[var(--ink-primary)]">
          Workspaces
        </h1>
        <p className="text-[13.5px] text-[var(--ink-muted)] mt-1.5">
          Manage engineering teams and assign permissions scoped per workspace.
        </p>
      </div>

      {/* Create Workspace Strip */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) createMutation.mutate();
        }}
        className="sheet p-5 flex flex-wrap gap-3 items-end"
      >
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
            Workspace name
          </label>
          <input
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Core Platform Team"
            className="input-field w-full px-3.5 py-2 text-[13.5px]"
          />
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
            Description
          </label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional scope"
            className="input-field w-full px-3.5 py-2 text-[13.5px]"
          />
        </div>
        <button
          type="submit"
          disabled={createMutation.isPending}
          className="btn-primary px-4 py-2 text-[13px] inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Create workspace
        </button>
      </form>

      {/* Stacked Structured Directory */}
      <div className="space-y-6">
        {workspaces.map((ws) => {
          const canManageMembers = ws.myRole === 'owner' || ws.myRole === 'admin';
          const isOwner = ws.myRole === 'owner';

          return (
            <section key={ws._id} className="sheet overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)] truncate">
                      {ws.name}
                    </h2>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-medium rounded border capitalize ${roleBadge(
                        ws.myRole || 'member'
                      )}`}
                    >
                      {ws.myRole || 'member'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                    {ws.description || 'Engineering workspace'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {canManageMembers && (
                    <button
                      onClick={() => {
                        setMemberModalWs(ws);
                        setMemberMode('invite');
                        setMemberRole('developer');
                      }}
                      className="btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
                    >
                      <UserPlus className="w-3.5 h-3.5 text-[var(--accent)]" /> Add member
                    </button>
                  )}
                  {isOwner && (
                    <button
                      onClick={() => {
                        setDeleteTarget(ws);
                        setDeleteStep(1);
                        setDeleteConfirmText('');
                      }}
                      className="btn-press p-1.5 text-[var(--ink-muted)] hover:text-[var(--danger)] rounded-md hover:bg-[var(--bg-hover)]"
                      title="Delete workspace"
                      aria-label={`Delete ${ws.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="px-5 py-2.5 bg-[var(--bg-inset)] border-b border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" /> Members ({ws.members.length})
                </span>
                <span>Roles apply only within {ws.name}</span>
              </div>

              <div className="divide-y divide-[var(--border-subtle)]">
                {ws.members.map((m, idx) => {
                  const memberUser = typeof m.user === 'object' ? m.user : null;
                  const memberId = (memberUser as any)?._id || memberUser?.id || '';
                  return (
                    <div
                      key={memberId || idx}
                      className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-[var(--bg-hover)] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <UserAvatar user={memberUser} size={28} />
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-medium text-[var(--ink-primary)] truncate">
                            {memberUser?.name || 'Member'}
                          </p>
                          <p className="text-xs text-[var(--ink-muted)] truncate">
                            {memberUser?.roleTitle || memberUser?.email || ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {m.role === 'owner' || !canManageMembers ? (
                          <span
                            className={`px-2 py-0.5 text-[11px] font-medium rounded border capitalize ${roleBadge(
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
                              className="input-field px-2.5 py-1 text-xs"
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
                              className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--danger)] rounded hover:bg-[var(--bg-canvas)]"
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
            </section>
          );
        })}
      </div>

      {/* Add / Create Member Modal */}
      {memberModalWs && (
        <div
          className="fixed inset-0 z-50 bg-[var(--bg-overlay)] flex items-center justify-center p-4"
          onClick={() => setMemberModalWs(null)}
        >
          <div
            className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg shadow-[var(--shadow-pop)] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                  Add member to {memberModalWs.name}
                </h2>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Role applies only to this workspace.
                </p>
              </div>
              <button
                onClick={() => setMemberModalWs(null)}
                aria-label="Close modal"
                className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-5 border-b border-[var(--border-subtle)] mb-5">
              <button
                type="button"
                onClick={() => setMemberMode('invite')}
                className={`pb-2 text-xs font-medium border-b-2 -mb-px transition-colors ${
                  memberMode === 'invite'
                    ? 'border-[var(--accent)] text-[var(--ink-primary)]'
                    : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                Invite existing user
              </button>
              <button
                type="button"
                onClick={() => setMemberMode('create')}
                className={`pb-2 text-xs font-medium border-b-2 -mb-px transition-colors ${
                  memberMode === 'create'
                    ? 'border-[var(--accent)] text-[var(--ink-primary)]'
                    : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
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
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    User email
                  </label>
                  <input
                    type="email"
                    required
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    placeholder="teammate@company.com"
                    className="input-field w-full px-3 py-2 text-[13.5px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Workspace role
                  </label>
                  <select
                    value={memberRole}
                    onChange={(e) => setMemberRole(e.target.value as AssignableRole)}
                    className="input-field w-full px-3 py-2 text-[13px]"
                  >
                    {ROLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label} ({opt.summary})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setMemberModalWs(null)}
                    className="btn-secondary px-3.5 py-2 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={addMemberMutation.isPending}
                    className="btn-primary px-4 py-2 text-xs"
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
                className="space-y-3.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                      Full name
                    </label>
                    <input
                      required
                      minLength={2}
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="input-field w-full px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                      Job title
                    </label>
                    <input
                      value={newUserRoleTitle}
                      onChange={(e) => setNewUserRoleTitle(e.target.value)}
                      placeholder="Backend Engineer"
                      className="input-field w-full px-3 py-2 text-[13px]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    placeholder="alex@company.com"
                    className="input-field w-full px-3 py-2 text-[13px]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                      Temporary password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={newUserPassword}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      placeholder="8+ characters"
                      className="input-field w-full px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                      Workspace role
                    </label>
                    <select
                      value={memberRole}
                      onChange={(e) => setMemberRole(e.target.value as AssignableRole)}
                      className="input-field w-full px-2.5 py-2 text-[13px]"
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
                    className="btn-secondary px-3.5 py-2 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createMemberMutation.isPending}
                    className="btn-primary px-4 py-2 text-xs"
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
        <div
          className="fixed inset-0 z-50 bg-[var(--bg-overlay)] flex items-center justify-center p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--danger-border)] rounded-lg shadow-[var(--shadow-pop)] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-md bg-[var(--danger-soft)] border border-[var(--danger-border)] flex items-center justify-center text-[var(--danger)]">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[var(--ink-primary)]">Delete workspace</h2>
                  <p className="text-xs text-[var(--ink-muted)]">Step {deleteStep} of 2</p>
                </div>
              </div>
              <button
                onClick={() => setDeleteTarget(null)}
                aria-label="Close modal"
                className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {deleteStep === 1 ? (
              <div className="space-y-5">
                <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                  You are about to delete{' '}
                  <strong className="text-[var(--ink-primary)]">{deleteTarget.name}</strong>. This
                  permanently removes every project, task, comment, notification, and GitHub mirror
                  inside it.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(null)}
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
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (deleteConfirmText === deleteTarget.name) {
                    deleteWorkspaceMutation.mutate(deleteTarget._id);
                  }
                }}
                className="space-y-4"
              >
                <p className="text-[13px] text-[var(--ink-secondary)]">
                  Type{' '}
                  <span className="font-mono text-[var(--danger)] select-all">
                    {deleteTarget.name}
                  </span>{' '}
                  to confirm deletion:
                </p>
                <input
                  autoFocus
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder={deleteTarget.name}
                  className="input-field w-full px-3 py-2 text-[13.5px]"
                />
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
                      onClick={() => setDeleteTarget(null)}
                      className="btn-secondary px-3.5 py-2 text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={
                        deleteConfirmText !== deleteTarget.name || deleteWorkspaceMutation.isPending
                      }
                      className="btn-danger px-4 py-2 text-xs"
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
        <div
          className="fixed inset-0 z-50 bg-[var(--bg-overlay)] flex items-center justify-center p-4"
          onClick={() => setRemoveTarget(null)}
        >
          <div
            className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--danger-border)] rounded-lg shadow-[var(--shadow-pop)] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-md bg-[var(--danger-soft)] border border-[var(--danger-border)] flex items-center justify-center text-[var(--danger)]">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[var(--ink-primary)]">Remove member</h2>
                  <p className="text-xs text-[var(--ink-muted)]">Step {removeStep} of 2</p>
                </div>
              </div>
              <button
                onClick={() => setRemoveTarget(null)}
                aria-label="Close modal"
                className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {removeStep === 1 ? (
              <div className="space-y-5">
                <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                  You are about to remove{' '}
                  <strong className="text-[var(--ink-primary)]">{removeTarget.memberName}</strong>{' '}
                  from <strong className="text-[var(--ink-primary)]">{removeTarget.wsName}</strong>.
                  They will immediately lose access to projects, tasks, and synced repositories.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setRemoveTarget(null)}
                    className="btn-secondary px-3.5 py-2 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setRemoveStep(2)}
                    className="btn-danger px-4 py-2 text-xs"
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
                className="space-y-4"
              >
                <p className="text-[13px] text-[var(--ink-secondary)]">
                  Type{' '}
                  <span className="font-mono text-[var(--danger)] select-all">
                    {removeTarget.confirmMatch}
                  </span>{' '}
                  to confirm removal:
                </p>
                <input
                  autoFocus
                  value={removeConfirmText}
                  onChange={(e) => setRemoveConfirmText(e.target.value)}
                  placeholder={removeTarget.confirmMatch}
                  className="input-field w-full px-3 py-2 text-[13.5px]"
                />
                <div className="flex justify-between items-center pt-1">
                  <button
                    type="button"
                    onClick={() => setRemoveStep(1)}
                    className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  >
                    Back
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setRemoveTarget(null)}
                      className="btn-secondary px-3.5 py-2 text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={
                        removeConfirmText !== removeTarget.confirmMatch ||
                        removeMemberMutation.isPending
                      }
                      className="btn-danger px-4 py-2 text-xs"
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
