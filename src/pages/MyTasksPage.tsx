import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Circle, Trash2, Calendar, CheckSquare } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import { getLabelStyle } from '../lib/labels';
import { getSafeErrorMessage } from '../lib/errors';
import { useWorkspace } from '../context/WorkspaceContext';
import { UserAvatar } from '../components/UserAvatar';
import type { Task } from '../types';

export function MyTasksPage() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useWorkspace();
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [onlyMine, setOnlyMine] = useState(false);

  const tasksQueryKey = ['tasks', status, priority, onlyMine, activeWorkspaceId];

  const { data: tasks = [], isLoading } = useQuery<Task[]>({
    queryKey: tasksQueryKey,
    enabled: Boolean(activeWorkspaceId),
    queryFn: async () => {
      const { data } = await api.get('/tasks', {
        params: {
          status,
          priority,
          assigneeId: onlyMine ? 'me' : undefined,
          workspaceId: activeWorkspaceId,
        },
      });
      return data.data;
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: string }) =>
      api.patch(`/tasks/${id}/status`, { status: nextStatus }),
    onMutate: async ({ id, nextStatus }) => {
      await queryClient.cancelQueries({ queryKey: tasksQueryKey });
      const previous = queryClient.getQueryData<Task[]>(tasksQueryKey);
      if (previous) {
        const updated = previous
          .map((t) => (t._id === id ? { ...t, status: nextStatus as Task['status'] } : t))
          .filter((t) => (status === 'all' ? true : t.status === status));
        queryClient.setQueryData<Task[]>(tasksQueryKey, updated);
      }
      return { previous };
    },
    onError: (err, _, context) => {
      if (context?.previous) {
        queryClient.setQueryData(tasksQueryKey, context.previous);
      }
      toast.error(getSafeErrorMessage(err, 'Failed to update status'));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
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
    <div className="space-y-5 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-white tracking-[-0.02em]">My Tasks</h1>
        <button
          onClick={() => setOnlyMine((v) => !v)}
          className={`btn-press px-4 py-2 rounded-md border text-[13px] font-medium transition-colors ${
            onlyMine
              ? 'bg-blue-600 border-blue-500 text-white'
              : 'bg-[#121216] border-[#1F1F25] text-zinc-200 hover:bg-[#18181D]'
          }`}
        >
          {onlyMine ? 'Assigned to me' : 'All workspace tasks'}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-0.5 bg-[#13141A] p-0.5 rounded-md border border-[#22242D] overflow-x-auto max-w-full">
          {['all', 'todo', 'in-progress', 'review', 'done'].map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`px-2.5 py-1 text-xs font-medium rounded capitalize whitespace-nowrap transition-colors ${
                status === s ? 'bg-[#22242D] text-zinc-100' : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-0.5 bg-[#13141A] p-0.5 rounded-md border border-[#22242D] overflow-x-auto max-w-full">
          {['all', 'high', 'medium', 'low'].map((p) => (
            <button
              key={p}
              onClick={() => setPriority(p)}
              className={`px-2.5 py-1 text-xs font-medium rounded capitalize whitespace-nowrap transition-colors ${
                priority === p ? 'bg-[#22242D] text-zinc-100' : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="h-48 bg-[#13141A] border border-[#22242D] rounded-lg animate-pulse" />
      ) : tasks.length === 0 ? (
        <div className="bg-[#13141A] border border-dashed border-[#2A2D39] rounded-lg p-12 text-center">
          <CheckCircle2 className="w-8 h-8 text-zinc-600 mx-auto mb-2.5" />
          <p className="text-sm text-zinc-300">No tasks match these filters</p>
        </div>
      ) : (
        <div className="bg-[#13141A] border border-[#22242D] rounded-lg divide-y divide-[#22242D]">
          {tasks.map((task) => {
            const pid = typeof task.projectId === 'object' ? task.projectId._id : task.projectId;
            const isOverdue = task.dueDate && task.status !== 'done' && new Date(task.dueDate) < new Date();
            return (
              <div
                key={task._id}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-4 hover:bg-[#171922] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() =>
                      statusMutation.mutate({
                        id: task._id,
                        nextStatus: task.status === 'done' ? 'todo' : 'done',
                      })
                    }
                    className={`p-0.5 rounded-full ${
                      task.status === 'done' ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                    aria-label="Toggle task completion"
                  >
                    {task.status === 'done' ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                  </button>
                  <div className="min-w-0">
                    <Link
                      to={`/projects/${pid}`}
                      className={`text-[13px] font-medium hover:text-blue-400 block truncate ${
                        task.status === 'done' ? 'line-through text-zinc-500' : 'text-zinc-100'
                      }`}
                    >
                      {task.title}
                    </Link>
                    <p className="text-xs text-zinc-500">
                      {typeof task.projectId === 'object' ? task.projectId.name : 'Project'} ·{' '}
                      <span className="capitalize">{task.priority}</span>
                      {task.assigneeId ? ` · ${task.assigneeId.name}` : ''}
                    </p>
                    {((task.labels && task.labels.length > 0) || (task.subtasks && task.subtasks.length > 0)) && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {(task.labels || []).slice(0, 4).map((lbl) => (
                          <span
                            key={lbl}
                            className={`px-1.5 py-0.5 text-[10px] font-medium rounded border ${getLabelStyle(lbl)}`}
                          >
                            {lbl}
                          </span>
                        ))}
                        {task.subtasks && task.subtasks.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-zinc-500 tabular-nums">
                            <CheckSquare className="w-3 h-3" />
                            {task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {task.assigneeId && (
                    <div className="inline-flex items-center gap-1.5 min-w-0">
                      <UserAvatar user={task.assigneeId} size={22} />
                      <span className="text-xs text-zinc-300 truncate max-w-[140px]">
                        {task.assigneeId.name}
                      </span>
                    </div>
                  )}
                  {task.dueDate && (
                    <span
                      className={`hidden sm:inline-flex items-center gap-1 text-[11px] tabular-nums ${
                        isOverdue ? 'text-rose-400' : 'text-zinc-500'
                      }`}
                    >
                      <Calendar className="w-3 h-3" />
                      {new Date(task.dueDate).toLocaleDateString()}
                    </span>
                  )}
                  <select
                    value={task.status}
                    onChange={(e) => statusMutation.mutate({ id: task._id, nextStatus: e.target.value })}
                    className="bg-[#09090B] border border-[#22242D] rounded-md px-2.5 py-1 text-xs text-zinc-200"
                  >
                    <option value="todo">To Do</option>
                    <option value="in-progress">In Progress</option>
                    <option value="review">Review</option>
                    <option value="done">Done</option>
                  </select>
                  <button
                    onClick={() => deleteMutation.mutate(task._id)}
                    className="p-1.5 text-zinc-500 hover:text-rose-400 rounded hover:bg-[#191B22]"
                    aria-label="Delete task"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
