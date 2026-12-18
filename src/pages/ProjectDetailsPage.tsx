import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DndContext, type DragEndEvent, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import { Plus, ArrowLeft, ExternalLink, MessageSquare, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import type { Task } from '../types';

const COLUMNS: Array<{ id: Task['status']; title: string; dot: string }> = [
  { id: 'todo', title: 'To Do', dot: 'bg-gray-400' },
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
      ? 'bg-rose-500/15 text-rose-400'
      : task.priority === 'medium'
      ? 'bg-amber-500/15 text-amber-400'
      : 'bg-blue-500/15 text-blue-400';

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={() => onSelect(task)}
      className={`bg-[#0F131C] border border-[#1E2536] hover:border-[#3B49DF]/60 rounded-xl p-3.5 cursor-grab active:cursor-grabbing transition-shadow ${
        isDragging ? 'opacity-70 shadow-xl ring-2 ring-indigo-500' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className={`px-2 py-0.5 text-[11px] font-medium rounded-full capitalize ${priorityColor}`}>
          {task.priority}
        </span>
        {task.githubIssueNumber && (
          <span className="text-[11px] text-indigo-400 font-mono">#{task.githubIssueNumber}</span>
        )}
      </div>
      <h4 className="text-sm font-medium text-white leading-snug">{task.title}</h4>
      {task.description && (
        <p className="text-xs text-gray-400 mt-1 line-clamp-2">{task.description}</p>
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
      className={`bg-[#151A26] border rounded-xl p-3.5 flex flex-col min-h-[420px] transition-colors ${
        isOver ? 'border-[#4F46E5] bg-[#171D2E]' : 'border-[#1E2536]'
      }`}
    >
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${dot}`} />
          <h3 className="text-sm font-semibold text-white">{title}</h3>
        </div>
        <span className="text-xs text-gray-400 bg-[#0F131C] px-2 py-0.5 rounded-full">
          {tasks.length}
        </span>
      </div>
      <div className="space-y-2.5 flex-1">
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
    onSuccess: () => {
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
    return <div className="h-64 bg-[#151A26] rounded-xl animate-pulse" />;
  }

  const tasks: Task[] = project?.tasks || [];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/projects" className="text-xs text-gray-400 hover:text-white flex items-center gap-1 mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Projects
          </Link>
          <h1 className="text-2xl font-bold text-white">{project?.name}</h1>
          <p className="text-sm text-gray-400 mt-0.5">{project?.description}</p>
        </div>
        <button
          onClick={() => setShowNewTask(true)}
          className="px-4 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium rounded-lg flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Task
        </button>
      </div>

      {/* Kanban Board */}
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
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

      {/* New Task Modal */}
      {showNewTask && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#151A26] border border-[#1E2536] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">New Task</h2>
              <button onClick={() => setShowNewTask(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createTaskMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Title</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Implement OAuth callback"
                  className="w-full bg-[#0B0E14] border border-[#1E2536] rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full bg-[#0B0E14] border border-[#1E2536] rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')}
                  className="w-full bg-[#0B0E14] border border-[#1E2536] rounded-lg px-3 py-2 text-sm text-white"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowNewTask(false)} className="px-4 py-2 text-sm text-gray-400">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-[#4F46E5] text-white text-sm font-medium rounded-lg">
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task Details + Comments Modal */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#151A26] border border-[#1E2536] rounded-2xl p-6 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-semibold text-white">{selectedTask.title}</h2>
                {selectedTask.githubIssueUrl && (
                  <a
                    href={selectedTask.githubIssueUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:underline mt-1"
                  >
                    GitHub Issue #{selectedTask.githubIssueNumber} <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => deleteTaskMutation.mutate(selectedTask._id)}
                  className="p-1.5 text-gray-400 hover:text-rose-400 rounded-md"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button onClick={() => setSelectedTask(null)} className="text-gray-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <p className="text-sm text-gray-300 mb-6">
              {selectedTask.description || 'No description provided.'}
            </p>

            <div className="border-t border-[#1E2536] pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1.5 mb-3">
                <MessageSquare className="w-3.5 h-3.5" /> Comments
              </h3>

              <div className="space-y-2.5 mb-4">
                {(taskDetails?.comments || []).map((c: any) => (
                  <div key={c._id} className="bg-[#0F131C] border border-[#1E2536] rounded-lg p-3">
                    <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                      <span className="font-medium text-gray-200">{c.userId?.name || 'User'}</span>
                      <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-xs text-gray-300">{c.content}</p>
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
                  className="flex-1 bg-[#0B0E14] border border-[#1E2536] rounded-lg px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-medium rounded-lg"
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
