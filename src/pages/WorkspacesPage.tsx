import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, Plus, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import { UserAvatar } from '../components/UserAvatar';
import type { Workspace } from '../types';

export function WorkspacesPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [selectedWs, setSelectedWs] = useState<string | null>(null);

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
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to create workspace'),
  });

  const addMemberMutation = useMutation({
    mutationFn: ({ wsId, email }: { wsId: string; email: string }) =>
      api.post(`/workspaces/${wsId}/members`, { email }),
    onSuccess: () => {
      toast.success('Member invited');
      setMemberEmail('');
      setSelectedWs(null);
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to invite member'),
  });

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div>
        <h1 className="text-xl font-semibold text-zinc-100 tracking-tight">Workspaces</h1>
        <p className="text-[13px] text-zinc-400 mt-0.5">Manage team spaces and collaborator access.</p>
      </div>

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
          className="btn-press px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-md inline-flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" /> Create workspace
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {workspaces.map((ws) => (
          <div key={ws._id} className="bg-[#13141A] border border-[#22242D] rounded-lg p-4 space-y-3.5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-md bg-[#191B22] border border-[#22242D] text-blue-400 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100">{ws.name}</h3>
                  <p className="text-xs text-zinc-500">{ws.description || 'Engineering workspace'}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedWs(selectedWs === ws._id ? null : ws._id)}
                className="text-xs text-blue-400 hover:text-blue-300 inline-flex items-center gap-1 font-medium"
              >
                <UserPlus className="w-3.5 h-3.5" /> Invite
              </button>
            </div>

            {selectedWs === ws._id && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addMemberMutation.mutate({ wsId: ws._id, email: memberEmail });
                }}
                className="flex gap-2"
              >
                <input
                  type="email"
                  required
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="teammate@example.com"
                  className="flex-1 bg-[#09090B] border border-[#22242D] rounded-md px-3 py-1.5 text-xs text-zinc-100"
                />
                <button type="submit" className="btn-press px-3 py-1.5 bg-blue-600 text-white text-xs rounded-md font-medium">
                  Add
                </button>
              </form>
            )}

            <div className="pt-3 border-t border-[#22242D] flex flex-wrap gap-1.5">
              {ws.members.map((m, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#0E0F13] border border-[#22242D] rounded text-[11px] text-zinc-300"
                >
                  <UserAvatar user={typeof m.user === 'object' ? m.user : null} size={18} />
                  {typeof m.user === 'object' ? m.user.name : 'Member'} · <span className="text-zinc-500">{m.role}</span>
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
