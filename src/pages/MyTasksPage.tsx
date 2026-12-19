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

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'todo', label: 'To do' },
  { id: 'in-progress', label: 'In progress' },
  { id: 'review', label: 'Review' },
  { id: 'done', label: 'Done' },
];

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
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Failed to delete task')),
  });

  const priorityBar = (p: Task['priority']) => {
    if (p === 'high') return 'bg-[var(--danger)]';
    if (p === 'medium') return 'bg-[var(--warn)]';
    return 'bg-[var(--border-strong)]';
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-semibold tracking-[-0.03em] leading-[1.1] text-[var(--ink-primary)]">
            My tasks
          </h1>
          <p className="text-[13.5px] text-[var(--ink-muted)] mt-1.5">
            Queue of tasks across this workspace, with owners and deadlines.
          </p>
        </div>
        <button
          onClick={() => setOnlyMine((v) => !v)}
          className={`px-3.5 py-2 text-[13px] ${onlyMine ? 'btn-primary' : 'btn-secondary'}`}
        >
          {onlyMine ? 'Assigned to me' : 'All workspace tasks'}
        </button>
      </div>

      {/* Underline Status Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-5 overflow-x-auto max-w-full">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatus(tab.id)}
              className={`pb-3 -mb-[13px] text-[13px] font-medium border-b-2 whitespace-nowrap transition-colors ${
                status === tab.id
                  ? 'border-[var(--accent)] text-[var(--ink-primary)]'
                  : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter by priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="input-field px-3 py-1.5 text-[13px]"
        >
          <option value="all">All priorities</option>
          <option value="high">High priority</option>
          <option value="medium">Medium priority</option>
          <option value="low">Low priority</option>
        </select>
      </div>

      {isLoading ? (
        <div className="h-52 sheet animate-pulse" />
      ) : tasks.length === 0 ? (
        <div className="sheet border-dashed p-12 text-center">
          <CheckCircle2 className="w-7 h-7 text-[var(--ink-muted)] mx-auto mb-2.5" strokeWidth={1.5} />
          <p className="text-sm text-[var(--ink-primary)] font-medium">No tasks match these filters</p>
        </div>
      ) : (
        <div className="sheet divide-y divide-[var(--border-subtle)] overflow-hidden">
          {tasks.map((task) => {
            const pid = typeof task.projectId === 'object' ? task.projectId._id : task.projectId;
            const isOverdue = task.dueDate && task.status !== 'done' && new Date(task.dueDate) < new Date();
            return (
              <div
                key={task._id}
                className="relative px-4 py-3.5 flex flex-wrap items-center justify-between gap-4 hover:bg-[var(--bg-hover)] transition-colors"
              >
                <span
                  className={`absolute left-0 top-0 bottom-0 w-[2.5px] ${priorityBar(task.priority)}`}
                  aria-hidden="true"
                />

                <div className="flex items-start gap-3 min-w-0 flex-1 pl-1">
                  <button
                    onClick={() =>
                      statusMutation.mutate({
                        id: task._id,
                        nextStatus: task.status === 'done' ? 'todo' : 'done',
                      })
                    }
                    className={`mt-0.5 shrink-0 ${
                      task.status === 'done'
                        ? 'text-[var(--accent)]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                    }`}
                    aria-label="Toggle task completion"
                  >
                    {task.status === 'done' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <Circle className="w-4 h-4" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <Link
                      to={`/projects/${pid}`}
                      className={`text-[13.5px] font-medium hover:text-[var(--accent)] block truncate ${
                        task.status === 'done'
                          ? 'line-through text-[var(--ink-muted)]'
                          : 'text-[var(--ink-primary)]'
                      }`}
                    >
                      {task.title}
                    </Link>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-[var(--ink-muted)]">
                      <span>{typeof task.projectId === 'object' ? task.projectId.name : 'Project'}</span>
                      <span className="capitalize">{task.priority}</span>
                      {(task.labels || []).slice(0, 3).map((lbl) => (
                        <span
                          key={lbl}
                          className={`px-1.5 py-0 text-[10.5px] font-medium rounded border ${getLabelStyle(lbl)}`}
                        >
                          {lbl}
                        </span>
                      ))}
                      {task.subtasks && task.subtasks.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[11px] tabular-nums">
                          <CheckSquare className="w-3 h-3" />
                          {task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 shrink-0">
                  {task.assigneeId && (
                    <div className="inline-flex items-center gap-1.5 min-w-0">
                      <UserAvatar user={task.assigneeId} size={22} />
                      <span className="text-xs font-medium text-[var(--ink-secondary)] truncate max-w-[130px]">
                        {task.assigneeId.name}
                      </span>
                    </div>
                  )}
                  {task.dueDate && (
                    <span
                      className={`hidden sm:inline-flex items-center gap-1 text-xs tabular-nums ${
                        isOverdue ? 'text-[var(--danger)] font-medium' : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      <Calendar className="w-3 h-3" />
                      {new Date(task.dueDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  )}
                  <select
                    value={task.status}
                    onChange={(e) => statusMutation.mutate({ id: task._id, nextStatus: e.target.value })}
                    aria-label="Task status"
                    className="input-field px-2.5 py-1 text-xs"
                  >
                    <option value="todo">To do</option>
                    <option value="in-progress">In progress</option>
                    <option value="review">Review</option>
                    <option value="done">Done</option>
                  </select>
                  <button
                    onClick={() => deleteMutation.mutate(task._id)}
                    aria-label="Delete task"
                    className="p-1 text-[var(--ink-muted)] hover:text-[var(--danger)] rounded"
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
