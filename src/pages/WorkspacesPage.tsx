import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, Plus, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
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
      toast.success('Member added');
      setMemberEmail('');
      setSelectedWs(null);
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to add member'),
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-white">Workspaces</h1>
        <p className="text-sm text-gray-400 mt-0.5">Organize your personal and team engineering spaces.</p>
      </div>

      {/* Create Workspace */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) createMutation.mutate();
        }}
        className="bg-[#151A26] border border-[#1E2536] rounded-xl p-5 flex flex-wrap gap-3 items-end"
      >
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-gray-300 mb-1">Workspace Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Core Platform Team"
            className="w-full bg-[#0B0E14] border border-[#1E2536] rounded-lg px-3 py-2 text-sm text-white"
          />
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-gray-300 mb-1">Description</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description"
            className="w-full bg-[#0B0E14] border border-[#1E2536] rounded-lg px-3 py-2 text-sm text-white"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium rounded-lg flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Create
        </button>
      </form>

      {/* Workspace List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {workspaces.map((ws) => (
          <div key={ws._id} className="bg-[#151A26] border border-[#1E2536] rounded-xl p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-white">{ws.name}</h3>
                  <p className="text-xs text-gray-400">{ws.description || 'Developer workspace'}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedWs(selectedWs === ws._id ? null : ws._id)}
                className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
              >
                <UserPlus className="w-3.5 h-3.5" /> Add Member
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
                  className="flex-1 bg-[#0B0E14] border border-[#1E2536] rounded-lg px-3 py-1.5 text-xs text-white"
                />
                <button type="submit" className="px-3 py-1.5 bg-[#4F46E5] text-white text-xs rounded-lg">
                  Invite
                </button>
              </form>
            )}

            <div className="pt-2 border-t border-[#1E2536] flex flex-wrap gap-2">
              {ws.members.map((m, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 bg-[#0F131C] border border-[#1E2536] rounded-full text-xs text-gray-300"
                >
                  {typeof m.user === 'object' ? m.user.name : 'Member'} ({m.role})
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
