import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DndContext, type DragEndEvent, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import { Plus, ArrowLeft, ExternalLink, MessageSquare, Trash2, X, GitBranch } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import type { Task } from '../types';

const COLUMNS: Array<{ id: Task['status']; title: string; dot: string }> = [
  { id: 'todo', title: 'To Do', dot: 'bg-zinc-400' },
  { id: 'in-progress', title: 'In Progress', dot: 'bg-blue-400' },
  { id: 'review', title: 'Review', dot: 'bg-amber-400' },
  { id: 'done', title: 'Done', dot: 'bg-emerald-400' },
];

function DraggableTaskCard({ task, onSelect }: { task: Task; onSelect: (t: Task) => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task._id,
    data: { status: task.status },
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  const priorityColor =
    task.priority === 'high'
      ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
      : task.priority === 'medium'
      ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
      : 'bg-zinc-500/10 text-zinc-400 border-zinc-600/30';

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={() => onSelect(task)}
      className={`bg-[#0E0F13] border border-[#22242D] hover:border-[#323544] rounded-md p-3 cursor-grab active:cursor-grabbing transition-colors ${
        isDragging ? 'opacity-80 shadow-xl ring-1 ring-blue-500' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className={`px-1.5 py-0.5 text-[10px] font-medium rounded border capitalize ${priorityColor}`}>
          {task.priority}
        </span>
        {task.githubIssueNumber && (
          <span className="text-[11px] text-blue-400 font-mono tabular-nums">#{task.githubIssueNumber}</span>
        )}
      </div>
      <h4 className="text-[13px] font-medium text-zinc-100 leading-snug">{task.title}</h4>
      {task.description && (
        <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{task.description}</p>
      )}
    </div>
  );
}

function KanbanColumn({
  id,
  title,
  dot,
  tasks,
  onSelectTask,
}: {
  id: string;
  title: string;
  dot: string;
  tasks: Task[];
  onSelectTask: (t: Task) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={`bg-[#13141A] border rounded-lg p-3 flex flex-col min-h-[440px] transition-colors ${
        isOver ? 'border-blue-500/70 bg-[#161822]' : 'border-[#22242D]'
      }`}
    >
      <div className="flex items-center justify-between mb-3 px-0.5">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${dot}`} />
          <h3 className="text-xs font-semibold text-zinc-200">{title}</h3>
        </div>
        <span className="text-[11px] text-zinc-400 tabular-nums bg-[#0E0F13] border border-[#22242D] px-1.5 py-0.5 rounded">
          {tasks.length}
        </span>
      </div>
      <div className="space-y-2 flex-1">
        {tasks.map((task) => (
          <DraggableTaskCard key={task._id} task={task} onSelect={onSelectTask} />
        ))}
      </div>
    </div>
  );
}

export function ProjectDetailsPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [showNewTask, setShowNewTask] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [commentText, setCommentText] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowNewTask(false);
        setSelectedTask(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  );

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: async () => {
      const { data } = await api.get(`/projects/${id}`);
      return data.data;
    },
  });

  const { data: taskDetails } = useQuery({
    queryKey: ['task', selectedTask?._id],
    enabled: Boolean(selectedTask?._id),
    queryFn: async () => {
      const { data } = await api.get(`/tasks/${selectedTask!._id}`);
      return data.data;
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: () =>
      api.post('/tasks', {
        title,
        description,
        priority,
        projectId: id,
        status: 'todo',
      }),
    onSuccess: () => {
      toast.success('Task created');
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      setShowNewTask(false);
      setTitle('');
      setDescription('');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to create task'),
  });

  const moveTaskMutation = useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: Task['status'] }) =>
      api.patch(`/tasks/${taskId}/status`, { status }),
    onSuccess: (_, vars) => {
      if (selectedTask && selectedTask._id === vars.taskId) {
        setSelectedTask({ ...selectedTask, status: vars.status });
      }
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to update task status'),
  });

  const addCommentMutation = useMutation({
    mutationFn: () => api.post(`/tasks/${selectedTask!._id}/comments`, { content: commentText }),
    onSuccess: () => {
      setCommentText('');
      queryClient.invalidateQueries({ queryKey: ['task', selectedTask?._id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to post comment'),
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (taskId: string) => api.delete(`/tasks/${taskId}`),
    onSuccess: () => {
      toast.success('Task deleted');
      setSelectedTask(null);
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to delete task'),
  });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const newStatus = over.id as Task['status'];
    const currentStatus = active.data.current?.status;
    if (newStatus && newStatus !== currentStatus) {
      moveTaskMutation.mutate({ taskId: String(active.id), status: newStatus });
    }
  };

  if (isLoading) {
    return <div className="h-64 bg-[#13141A] border border-[#22242D] rounded-lg animate-pulse" />;
  }

  const tasks: Task[] = project?.tasks || [];

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/projects" className="text-xs text-zinc-400 hover:text-zinc-200 inline-flex items-center gap-1 mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> Projects
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold text-zinc-100 tracking-tight">{project?.name}</h1>
            {project?.githubRepo && (
              <a
                href={project.githubRepo.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#13141A] border border-[#22242D] hover:border-[#323544] rounded text-[11px] font-mono text-zinc-300"
              >
                <GitBranch className="w-3 h-3 text-blue-400" />
                {project.githubRepo.fullName}
                <ExternalLink className="w-2.5 h-2.5 text-zinc-500" />
              </a>
            )}
          </div>
          {project?.description && (
            <p className="text-[13px] text-zinc-400 mt-1">{project.description}</p>
          )}
        </div>
        <button
          onClick={() => setShowNewTask(true)}
          className="btn-press px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-md inline-flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          New task
        </button>
      </div>

      {/* Kanban Board */}
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {COLUMNS.map((col) => (
            <KanbanColumn
              key={col.id}
              id={col.id}
              title={col.title}
              dot={col.dot}
              tasks={tasks.filter((t) => t.status === col.id)}
              onSelectTask={setSelectedTask}
            />
          ))}
        </div>
      </DndContext>

      {showNewTask && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#13141A] border border-[#22242D] rounded-lg p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-zinc-100">New task</h2>
              <button onClick={() => setShowNewTask(false)} className="text-zinc-500 hover:text-zinc-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createTaskMutation.mutate();
              }}
              className="space-y-3.5"
            >
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Title</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Implement OAuth callback"
                  className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')}
                  className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowNewTask(false)} className="px-3 py-1.5 text-xs text-zinc-400">
                  Cancel
                </button>
                <button type="submit" className="btn-press px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-md">
                  Create task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedTask && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#13141A] border border-[#22242D] rounded-lg p-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <h2 className="text-base font-semibold text-zinc-100">{selectedTask.title}</h2>
                {selectedTask.githubIssueUrl && (
                  <a
                    href={selectedTask.githubIssueUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-mono text-blue-400 hover:underline mt-1"
                  >
                    GitHub issue #{selectedTask.githubIssueNumber} <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => deleteTaskMutation.mutate(selectedTask._id)}
                  className="p-1.5 text-zinc-500 hover:text-rose-400 rounded hover:bg-[#191B22]"
                  title="Delete task"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button onClick={() => setSelectedTask(null)} className="p-1.5 text-zinc-500 hover:text-zinc-200">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 mb-4">
              <label className="text-xs text-zinc-400">Status</label>
              <select
                value={selectedTask.status}
                onChange={(e) =>
                  moveTaskMutation.mutate({
                    taskId: selectedTask._id,
                    status: e.target.value as Task['status'],
                  })
                }
                className="bg-[#09090B] border border-[#22242D] rounded-md px-2.5 py-1 text-xs text-zinc-200"
              >
                <option value="todo">To Do</option>
                <option value="in-progress">In Progress</option>
                <option value="review">Review</option>
                <option value="done">Done</option>
              </select>
            </div>

            <p className="text-[13px] text-zinc-300 leading-relaxed mb-5">
              {selectedTask.description || 'No description provided.'}
            </p>

            <div className="border-t border-[#22242D] pt-4">
              <h3 className="text-xs font-medium text-zinc-400 inline-flex items-center gap-1.5 mb-3">
                <MessageSquare className="w-3.5 h-3.5" /> Comments
              </h3>

              <div className="space-y-2 mb-3.5">
                {(taskDetails?.comments || []).map((c: any) => (
                  <div key={c._id} className="bg-[#0E0F13] border border-[#22242D] rounded-md p-2.5">
                    <div className="flex items-center justify-between text-[11px] text-zinc-500 mb-1">
                      <span className="font-medium text-zinc-300">{c.userId?.name || 'User'}</span>
                      <span className="tabular-nums">{new Date(c.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-xs text-zinc-300">{c.content}</p>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (commentText.trim()) addCommentMutation.mutate();
                }}
                className="flex gap-2"
              >
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment..."
                  className="flex-1 bg-[#09090B] border border-[#22242D] rounded-md px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="btn-press px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-md"
                >
                  Post
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
