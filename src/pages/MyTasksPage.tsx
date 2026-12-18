import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import type { Task } from '../types';

export function MyTasksPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('all');

  const { data: tasks = [], isLoading } = useQuery<Task[]>({
    queryKey: ['tasks', status],
    queryFn: async () => {
      const { data } = await api.get('/tasks', { params: { status } });
      return data.data;
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: string }) =>
      api.patch(`/tasks/${id}/status`, { status: nextStatus }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Task status updated');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to update status'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/tasks/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      toast.success('Task deleted');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to delete task'),
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">My Tasks</h1>
          <p className="text-sm text-gray-400 mt-0.5">All tasks across your workspaces and projects.</p>
        </div>
        <div className="flex items-center gap-1 bg-[#151A26] p-1 rounded-lg border border-[#1E2536]">
          {['all', 'todo', 'in-progress', 'review', 'done'].map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                status === s ? 'bg-[#3B49DF] text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="h-48 bg-[#151A26] rounded-xl animate-pulse" />
      ) : tasks.length === 0 ? (
        <div className="bg-[#151A26] border border-dashed border-[#1E2536] rounded-xl p-12 text-center">
          <CheckCircle2 className="w-10 h-10 text-gray-500 mx-auto mb-3" />
          <p className="text-sm text-gray-300">No tasks match this filter.</p>
        </div>
      ) : (
        <div className="bg-[#151A26] border border-[#1E2536] rounded-xl divide-y divide-[#1E2536]">
          {tasks.map((task) => (
            <div key={task._id} className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#181E2C]">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() =>
                    statusMutation.mutate({
                      id: task._id,
                      nextStatus: task.status === 'done' ? 'todo' : 'done',
                    })
                  }
                  className={`p-1 rounded-full ${
                    task.status === 'done' ? 'text-emerald-400' : 'text-gray-500 hover:text-gray-300'
                  }`}
                >
                  {task.status === 'done' ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                </button>
                <div className="min-w-0">
                  <p className={`text-sm font-medium ${task.status === 'done' ? 'line-through text-gray-500' : 'text-white'}`}>
                    {task.title}
                  </p>
                  <p className="text-xs text-gray-400">
                    {typeof task.projectId === 'object' ? task.projectId.name : 'Project'} · Priority:{' '}
                    <span className="capitalize">{task.priority}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={task.status}
                  onChange={(e) => statusMutation.mutate({ id: task._id, nextStatus: e.target.value })}
                  className="bg-[#0B0E14] border border-[#1E2536] rounded-lg px-2.5 py-1.5 text-xs text-gray-200"
                >
                  <option value="todo">To Do</option>
                  <option value="in-progress">In Progress</option>
                  <option value="review">Review</option>
                  <option value="done">Done</option>
                </select>
                <button
                  onClick={() => deleteMutation.mutate(task._id)}
                  className="p-1.5 text-gray-500 hover:text-rose-400 rounded-md"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
