import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  Plus,
  ArrowLeft,
  ExternalLink,
  MessageSquare,
  Trash2,
  X,
  GitBranch,
  LayoutGrid,
  List as ListIcon,
  Calendar,
  RefreshCw,
  Star,
  GitFork,
  PlusCircle,
  Check,
  CheckSquare,
  Square,
  Tag,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import { safeExternalUrl } from '../lib/url';
import { getSafeErrorMessage } from '../lib/errors';
import { getLabelStyle, PRESET_LABELS } from '../lib/labels';
import { useWorkspace } from '../context/WorkspaceContext';
import { UserAvatar } from '../components/UserAvatar';
import type { Task, TaskSubtask, User } from '../types';

const COLUMNS: Array<{ id: Task['status']; title: string; dot: string }> = [
  { id: 'todo', title: 'To do', dot: 'bg-[var(--ink-muted)]' },
  { id: 'in-progress', title: 'In progress', dot: 'bg-[var(--accent)]' },
  { id: 'review', title: 'Review', dot: 'bg-[var(--warn)]' },
  { id: 'done', title: 'Done', dot: 'bg-[var(--ok)]' },
];

function priorityDotColor(priority: Task['priority']) {
  if (priority === 'high') return 'bg-[var(--danger)]';
  if (priority === 'medium') return 'bg-[var(--warn)]';
  return 'bg-[var(--border-strong)]';
}

function DraggableTaskCard({ task, onSelect }: { task: Task; onSelect: (t: Task) => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task._id,
    data: { status: task.status },
  });

  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  const isOverdue = task.dueDate && task.status !== 'done' && new Date(task.dueDate) < new Date();
  const labels = task.labels || [];
  const subtasks = task.subtasks || [];
  const completedSubtasks = subtasks.filter((s) => s.completed).length;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={() => onSelect(task)}
      className={`bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] rounded-md p-3.5 cursor-grab active:cursor-grabbing transition-colors shadow-[var(--shadow-sheet)] ${
        isDragging ? 'opacity-90 ring-2 ring-[var(--accent)] shadow-[var(--shadow-pop)] z-20' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-muted)] capitalize">
          <span className={`w-1.5 h-1.5 rounded-full ${priorityDotColor(task.priority)}`} />
          {task.priority}
        </span>
        {task.githubIssueNumber && (
          <span className="text-[11px] text-[var(--accent)] font-mono tabular-nums">
            #{task.githubIssueNumber}
          </span>
        )}
      </div>

      <h4 className="text-[13.5px] font-medium text-[var(--ink-primary)] leading-snug">
        {task.title}
      </h4>
      {task.description && (
        <p className="text-xs text-[var(--ink-muted)] mt-1 line-clamp-2 leading-relaxed">
          {task.description}
        </p>
      )}

      {labels.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2.5">
          {labels.slice(0, 3).map((lbl) => (
            <span
              key={lbl}
              className={`px-1.5 py-0.5 text-[10.5px] font-medium rounded border ${getLabelStyle(lbl)}`}
            >
              {lbl}
            </span>
          ))}
          {labels.length > 3 && (
            <span className="px-1.5 py-0.5 text-[10.5px] text-[var(--ink-muted)] border border-[var(--border-subtle)] rounded">
              +{labels.length - 3}
            </span>
          )}
        </div>
      )}

      {(task.assigneeId || task.dueDate || subtasks.length > 0) && (
        <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {task.dueDate && (
              <span
                className={`inline-flex items-center gap-1 text-[11px] tabular-nums shrink-0 ${
                  isOverdue ? 'text-[var(--danger)] font-medium' : 'text-[var(--ink-muted)]'
                }`}
              >
                <Calendar className="w-3 h-3" />
                {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </span>
            )}
            {subtasks.length > 0 && (
              <span
                className={`inline-flex items-center gap-1 text-[11px] tabular-nums shrink-0 ${
                  completedSubtasks === subtasks.length ? 'text-[var(--ok)] font-medium' : 'text-[var(--ink-muted)]'
                }`}
                title={`${completedSubtasks} of ${subtasks.length} subtasks completed`}
              >
                <CheckSquare className="w-3 h-3" />
                {completedSubtasks}/{subtasks.length}
              </span>
            )}
          </div>
          {task.assigneeId && (
            <div className="inline-flex items-center gap-1.5 min-w-0 ml-auto">
              <UserAvatar user={task.assigneeId} size={20} />
              <span className="text-[11.5px] font-medium text-[var(--ink-secondary)] truncate max-w-[115px]">
                {task.assigneeId.name}
              </span>
            </div>
          )}
        </div>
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
      className={`rounded-lg p-2.5 flex flex-col min-h-[380px] transition-colors border ${
        isOver
          ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
          : 'bg-[var(--bg-shell)]/65 dark:bg-[var(--bg-inset)] border-[var(--border-subtle)]'
      }`}
    >
      <div className="flex items-center justify-between px-1.5 py-1.5 mb-2">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${dot}`} />
          <h3 className="text-[13px] font-semibold text-[var(--ink-primary)]">{title}</h3>
        </div>
        <span className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
          {tasks.length}
        </span>
      </div>

      <div className="space-y-2.5 flex-1">
        {tasks.map((task) => (
          <DraggableTaskCard key={task._id} task={task} onSelect={onSelectTask} />
        ))}
        {tasks.length === 0 && (
          <div className="h-24 border border-dashed border-[var(--border-strong)]/60 rounded-md flex items-center justify-center text-xs text-[var(--ink-muted)]">
            Drop task here
          </div>
        )}
      </div>
    </div>
  );
}

export function ProjectDetailsPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { activeWorkspaceId, setActiveWorkspaceId } = useWorkspace();

  const [view, setView] = useState<'board' | 'list' | 'github'>('board');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [labelFilter, setLabelFilter] = useState<string>('all');
  const [showNewTask, setShowNewTask] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [assigneeId, setAssigneeId] = useState<string>('');
  const [dueDate, setDueDate] = useState<string>('');
  const [newTaskLabels, setNewTaskLabels] = useState<string[]>([]);
  const [newTaskLabelInput, setNewTaskLabelInput] = useState('');

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [commentText, setCommentText] = useState('');
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [detailLabelInput, setDetailLabelInput] = useState('');
  const [ghTab, setGhTab] = useState<'issues' | 'pulls' | 'commits'>('issues');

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

  useEffect(() => {
    if (project?.workspaceId && project.workspaceId !== activeWorkspaceId) {
      setActiveWorkspaceId(project.workspaceId);
    }
  }, [project?.workspaceId, activeWorkspaceId, setActiveWorkspaceId]);

  const { data: taskDetails } = useQuery({
    queryKey: ['task', selectedTask?._id],
    enabled: Boolean(selectedTask?._id),
    queryFn: async () => {
      const { data } = await api.get(`/tasks/${selectedTask!._id}`);
      return data.data;
    },
  });

  const repoId = project?.githubRepo?._id;

  const { data: ghIssues = [], isFetching: loadingIssues } = useQuery({
    queryKey: ['repo-issues', repoId],
    enabled: Boolean(repoId && view === 'github' && ghTab === 'issues'),
    queryFn: async () => {
      const { data } = await api.get(`/github/repositories/${repoId}/issues`);
      return data.data;
    },
  });

  const { data: ghPulls = [], isFetching: loadingPulls } = useQuery({
    queryKey: ['repo-pulls', repoId],
    enabled: Boolean(repoId && view === 'github' && ghTab === 'pulls'),
    queryFn: async () => {
      const { data } = await api.get(`/github/repositories/${repoId}/pulls`);
      return data.data;
    },
  });

  const { data: ghCommits = [], isFetching: loadingCommits } = useQuery({
    queryKey: ['repo-commits', repoId],
    enabled: Boolean(repoId && view === 'github' && ghTab === 'commits'),
    queryFn: async () => {
      const { data } = await api.get(`/github/repositories/${repoId}/commits`);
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
        assigneeId: assigneeId || null,
        dueDate: dueDate || null,
        labels: newTaskLabels,
      }),
    onSuccess: () => {
      toast.success('Task created');
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      setShowNewTask(false);
      setTitle('');
      setDescription('');
      setAssigneeId('');
      setDueDate('');
      setNewTaskLabels([]);
      setNewTaskLabelInput('');
    },
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Failed to create task')),
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ taskId, payload }: { taskId: string; payload: Record<string, any> }) =>
      api.patch(`/tasks/${taskId}`, payload),
    onMutate: async ({ taskId, payload }) => {
      await queryClient.cancelQueries({ queryKey: ['project', id] });
      const previousProject = queryClient.getQueryData<any>(['project', id]);
      const previousSelected = selectedTask;

      const patchTask = (task: Task): Task => {
        const next: Task = { ...task, ...payload };
        if ('assigneeId' in payload) {
          if (!payload.assigneeId) {
            next.assigneeId = null;
          } else {
            const found = (previousProject?.members || []).find(
              (m: any) => (m._id || m.id) === payload.assigneeId
            );
            if (found) next.assigneeId = found;
          }
        }
        return next;
      };

      if (previousProject?.tasks) {
        queryClient.setQueryData(['project', id], {
          ...previousProject,
          tasks: previousProject.tasks.map((t: Task) => (t._id === taskId ? patchTask(t) : t)),
        });
      }
      if (selectedTask && selectedTask._id === taskId) {
        setSelectedTask(patchTask(selectedTask));
      }
      return { previousProject, previousSelected };
    },
    onSuccess: (res) => {
      if (selectedTask && selectedTask._id === res.data.data._id) {
        setSelectedTask(res.data.data);
      }
    },
    onError: (err, _, context) => {
      if (context?.previousProject) queryClient.setQueryData(['project', id], context.previousProject);
      if (context?.previousSelected) setSelectedTask(context.previousSelected);
      toast.error(getSafeErrorMessage(err, 'Failed to update task'));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const moveTaskMutation = useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: Task['status'] }) =>
      api.patch(`/tasks/${taskId}/status`, { status }),
    onMutate: async ({ taskId, status }) => {
      await queryClient.cancelQueries({ queryKey: ['project', id] });
      const previousProject = queryClient.getQueryData<any>(['project', id]);
      const previousSelected = selectedTask;

      if (previousProject?.tasks) {
        queryClient.setQueryData(['project', id], {
          ...previousProject,
          tasks: previousProject.tasks.map((t: Task) => (t._id === taskId ? { ...t, status } : t)),
        });
      }
      if (selectedTask && selectedTask._id === taskId) {
        setSelectedTask({ ...selectedTask, status });
      }
      return { previousProject, previousSelected };
    },
    onError: (err, _, context) => {
      if (context?.previousProject) queryClient.setQueryData(['project', id], context.previousProject);
      if (context?.previousSelected) setSelectedTask(context.previousSelected);
      toast.error(getSafeErrorMessage(err, 'Failed to update status'));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: () => api.post(`/tasks/${selectedTask!._id}/comments`, { content: commentText }),
    onSuccess: () => {
      setCommentText('');
      queryClient.invalidateQueries({ queryKey: ['task', selectedTask?._id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Failed to post comment')),
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (taskId: string) => api.delete(`/tasks/${taskId}`),
    onSuccess: () => {
      toast.success('Task deleted');
      setSelectedTask(null);
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Failed to delete task')),
  });

  const syncRepoMutation = useMutation({
    mutationFn: () => api.post(`/github/repositories/${repoId}/sync`),
    onSuccess: () => {
      toast.success('Repository synchronized');
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      queryClient.invalidateQueries({ queryKey: ['github-repos'] });
    },
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Failed to sync repository')),
  });

  const convertIssueMutation = useMutation({
    mutationFn: (issue: any) =>
      api.post(`/github/repositories/${repoId}/convert-issue`, {
        issueNumber: issue.number,
      }),
    onSuccess: () => {
      toast.success('Issue added to board');
      queryClient.invalidateQueries({ queryKey: ['project', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Failed to convert issue')),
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
    return <div className="h-72 sheet animate-pulse max-w-7xl mx-auto" />;
  }

  const allTasks: Task[] = project?.tasks || [];
  const availableLabels = Array.from(
    new Set(allTasks.flatMap((t) => t.labels || []).filter(Boolean))
  ).sort();
  const tasks = allTasks.filter((t) => {
    if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
    if (labelFilter !== 'all' && !(t.labels || []).includes(labelFilter)) return false;
    return true;
  });
  const members: Array<User & { _id?: string; role?: string }> = project?.members || [];
  const linkedIssueNumbers = new Set(
    allTasks.map((t) => t.githubIssueNumber).filter((n): n is number => typeof n === 'number')
  );

  const addLabelToNewTask = (raw: string) => {
    const clean = raw.trim().toLowerCase().slice(0, 24);
    if (!clean) return;
    setNewTaskLabels((prev) => (prev.includes(clean) || prev.length >= 8 ? prev : [...prev, clean]));
    setNewTaskLabelInput('');
  };

  const addLabelToSelected = (raw: string) => {
    if (!selectedTask) return;
    const clean = raw.trim().toLowerCase().slice(0, 24);
    if (!clean) return;
    const current = selectedTask.labels || [];
    if (current.includes(clean) || current.length >= 8) return;
    updateTaskMutation.mutate({
      taskId: selectedTask._id,
      payload: { labels: [...current, clean] },
    });
    setDetailLabelInput('');
  };

  const removeLabelFromSelected = (label: string) => {
    if (!selectedTask) return;
    updateTaskMutation.mutate({
      taskId: selectedTask._id,
      payload: { labels: (selectedTask.labels || []).filter((l) => l !== label) },
    });
  };

  const addSubtaskToSelected = () => {
    if (!selectedTask) return;
    const clean = newSubtaskTitle.trim().slice(0, 140);
    if (!clean) return;
    const current: TaskSubtask[] = selectedTask.subtasks || [];
    if (current.length >= 30) {
      toast.error('Maximum 30 subtasks per task');
      return;
    }
    updateTaskMutation.mutate({
      taskId: selectedTask._id,
      payload: { subtasks: [...current, { title: clean, completed: false }] },
    });
    setNewSubtaskTitle('');
  };

  const toggleSubtaskOnSelected = (index: number) => {
    if (!selectedTask) return;
    const next = (selectedTask.subtasks || []).map((s, i) =>
      i === index ? { ...s, completed: !s.completed } : s
    );
    updateTaskMutation.mutate({
      taskId: selectedTask._id,
      payload: { subtasks: next },
    });
  };

  const deleteSubtaskFromSelected = (index: number) => {
    if (!selectedTask) return;
    updateTaskMutation.mutate({
      taskId: selectedTask._id,
      payload: { subtasks: (selectedTask.subtasks || []).filter((_, i) => i !== index) },
    });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            to="/projects"
            className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] inline-flex items-center gap-1.5 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Projects
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[28px] font-semibold tracking-[-0.03em] leading-[1.1] text-[var(--ink-primary)]">
              {project?.name}
            </h1>
            {project?.githubRepo && safeExternalUrl(project.githubRepo.url) && (
              <a
                href={safeExternalUrl(project.githubRepo.url)!}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono text-[var(--ink-secondary)]"
              >
                <GitBranch className="w-3.5 h-3.5 text-[var(--accent)]" />
                {project.githubRepo.fullName}
                <ExternalLink className="w-3 h-3 text-[var(--ink-muted)]" />
              </a>
            )}
          </div>
          {project?.description && (
            <p className="text-[13.5px] text-[var(--ink-muted)] mt-1.5 max-w-2xl">
              {project.description}
            </p>
          )}
        </div>

        <button
          onClick={() => setShowNewTask(true)}
          className="btn-primary px-4 py-2 text-[13px] inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          New task
        </button>
      </div>

      {/* Underline View Tabs & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-5 overflow-x-auto max-w-full">
          <button
            onClick={() => setView('board')}
            className={`pb-3 -mb-[13px] text-[13px] font-medium inline-flex items-center gap-1.5 border-b-2 transition-colors ${
              view === 'board'
                ? 'border-[var(--accent)] text-[var(--ink-primary)]'
                : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" /> Board
          </button>
          <button
            onClick={() => setView('list')}
            className={`pb-3 -mb-[13px] text-[13px] font-medium inline-flex items-center gap-1.5 border-b-2 transition-colors ${
              view === 'list'
                ? 'border-[var(--accent)] text-[var(--ink-primary)]'
                : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <ListIcon className="w-3.5 h-3.5" /> List
          </button>
          {project?.githubRepo && (
            <button
              onClick={() => setView('github')}
              className={`pb-3 -mb-[13px] text-[13px] font-medium inline-flex items-center gap-1.5 border-b-2 transition-colors ${
                view === 'github'
                  ? 'border-[var(--accent)] text-[var(--ink-primary)]'
                  : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" /> GitHub
            </button>
          )}
        </div>

        {view !== 'github' && (
          <div className="flex flex-wrap items-center gap-2">
            {availableLabels.length > 0 && (
              <select
                aria-label="Filter by label"
                value={labelFilter}
                onChange={(e) => setLabelFilter(e.target.value)}
                className="input-field px-2.5 py-1.5 text-xs"
              >
                <option value="all">All labels</option>
                {availableLabels.map((lbl) => (
                  <option key={lbl} value={lbl}>
                    {lbl}
                  </option>
                ))}
              </select>
            )}
            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="input-field px-2.5 py-1.5 text-xs"
            >
              <option value="all">All priorities</option>
              <option value="high">High priority</option>
              <option value="medium">Medium priority</option>
              <option value="low">Low priority</option>
            </select>
          </div>
        )}
      </div>

      {/* Board View */}
      {view === 'board' && (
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
      )}

      {/* List View */}
      {view === 'list' && (
        <div className="sheet overflow-x-auto">
          <table className="w-full min-w-[600px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--ink-muted)]">
                <th className="py-2.5 px-4 font-medium">Task</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-3 font-medium">Priority</th>
                <th className="py-2.5 px-3 font-medium">Assignee</th>
                <th className="py-2.5 px-4 font-medium text-right">Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-[13px]">
              {tasks.map((task) => (
                <tr key={task._id} className="hover:bg-[var(--bg-hover)] transition-colors">
                  <td className="py-3 px-4">
                    <button
                      onClick={() => setSelectedTask(task)}
                      className="text-left font-medium text-[var(--ink-primary)] hover:text-[var(--accent)]"
                    >
                      {task.title}
                    </button>
                    {((task.labels && task.labels.length > 0) || (task.subtasks && task.subtasks.length > 0)) && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {(task.labels || []).map((lbl) => (
                          <span
                            key={lbl}
                            className={`px-1.5 py-0.5 text-[10.5px] font-medium rounded border ${getLabelStyle(lbl)}`}
                          >
                            {lbl}
                          </span>
                        ))}
                        {task.subtasks && task.subtasks.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)] tabular-nums">
                            <CheckSquare className="w-3 h-3" />
                            {task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length}
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <select
                      value={task.status}
                      onChange={(e) =>
                        moveTaskMutation.mutate({ taskId: task._id, status: e.target.value as Task['status'] })
                      }
                      className="input-field px-2 py-1 text-xs"
                    >
                      <option value="todo">To do</option>
                      <option value="in-progress">In progress</option>
                      <option value="review">Review</option>
                      <option value="done">Done</option>
                    </select>
                  </td>
                  <td className="py-3 px-3">
                    <span className="inline-flex items-center gap-1.5 text-xs capitalize text-[var(--ink-secondary)]">
                      <span className={`w-1.5 h-1.5 rounded-full ${priorityDotColor(task.priority)}`} />
                      {task.priority}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-xs text-[var(--ink-secondary)]">
                    {task.assigneeId ? (
                      <span className="inline-flex items-center gap-2">
                        <UserAvatar user={task.assigneeId} size={20} />
                        {task.assigneeId.name}
                      </span>
                    ) : (
                      <span className="text-[var(--ink-muted)]">Unassigned</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right text-xs text-[var(--ink-muted)] tabular-nums">
                    {task.dueDate
                      ? new Date(task.dueDate).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Embedded GitHub View */}
      {view === 'github' && project?.githubRepo && (
        <div className="sheet overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--ink-secondary)] tabular-nums">
              <span className="font-mono text-sm font-semibold text-[var(--ink-primary)]">
                {project.githubRepo.fullName}
              </span>
              <span className="inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5 text-[var(--warn)]" /> {project.githubRepo.stars.toLocaleString()}
              </span>
              <span className="inline-flex items-center gap-1">
                <GitFork className="w-3.5 h-3.5 text-[var(--ink-muted)]" /> {project.githubRepo.forks.toLocaleString()}
              </span>
              <span className="text-[var(--ink-muted)]">{project.githubRepo.language}</span>
            </div>
            <button
              onClick={() => syncRepoMutation.mutate()}
              disabled={syncRepoMutation.isPending}
              className="btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncRepoMutation.isPending ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          <div className="px-5 flex gap-5 border-b border-[var(--border-subtle)] bg-[var(--bg-inset)]">
            {(['issues', 'pulls', 'commits'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setGhTab(t)}
                className={`py-2.5 text-xs font-medium capitalize border-b-2 -mb-px transition-colors ${
                  ghTab === t
                    ? 'border-[var(--accent)] text-[var(--ink-primary)]'
                    : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {t === 'pulls' ? 'Pull requests' : t}
              </button>
            ))}
          </div>

          <div className="divide-y divide-[var(--border-subtle)] max-h-[440px] overflow-y-auto">
            {ghTab === 'issues' &&
              (loadingIssues ? (
                <p className="p-5 text-xs text-[var(--ink-muted)]">Fetching issues…</p>
              ) : (
                ghIssues.map((issue: any) => {
                  const alreadyLinked = linkedIssueNumbers.has(issue.number);
                  const issueHref = safeExternalUrl(issue.url);
                  return (
                    <div key={issue.id} className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--bg-hover)]">
                      <div className="min-w-0">
                        {issueHref ? (
                          <a
                            href={issueHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[13.5px] font-medium text-[var(--ink-primary)] hover:text-[var(--accent)] truncate block"
                          >
                            <span className="font-mono text-[var(--ink-muted)] mr-2">#{issue.number}</span>
                            {issue.title}
                          </a>
                        ) : (
                          <span className="text-[13.5px] font-medium text-[var(--ink-primary)] truncate block">
                            <span className="font-mono text-[var(--ink-muted)] mr-2">#{issue.number}</span>
                            {issue.title}
                          </span>
                        )}
                        <p className="text-xs text-[var(--ink-muted)] mt-0.5">Opened by {issue.author}</p>
                      </div>
                      {alreadyLinked ? (
                        <span className="px-2.5 py-1 bg-[var(--ok-soft)] border border-[var(--ok-border)] text-[var(--ok)] text-xs font-medium rounded inline-flex items-center gap-1 shrink-0">
                          <Check className="w-3.5 h-3.5" /> Linked
                        </span>
                      ) : (
                        <button
                          onClick={() => convertIssueMutation.mutate(issue)}
                          className="btn-secondary px-2.5 py-1 text-xs inline-flex items-center gap-1 shrink-0"
                        >
                          <PlusCircle className="w-3.5 h-3.5 text-[var(--accent)]" /> Create task
                        </button>
                      )}
                    </div>
                  );
                })
              ))}

            {ghTab === 'pulls' &&
              (loadingPulls ? (
                <p className="p-5 text-xs text-[var(--ink-muted)]">Fetching pull requests…</p>
              ) : (
                ghPulls.map((pr: any) => {
                  const prHref = safeExternalUrl(pr.url);
                  return (
                    <div key={pr.id} className="px-5 py-3.5 hover:bg-[var(--bg-hover)]">
                      {prHref ? (
                        <a
                          href={prHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[13.5px] font-medium text-[var(--ink-primary)] hover:text-[var(--accent)]"
                        >
                          <span className="font-mono text-[var(--ink-muted)] mr-2">#{pr.number}</span>
                          {pr.title}
                        </a>
                      ) : (
                        <span className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                          <span className="font-mono text-[var(--ink-muted)] mr-2">#{pr.number}</span>
                          {pr.title}
                        </span>
                      )}
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5 capitalize">
                        {pr.merged ? 'Merged' : pr.state} by {pr.author}
                      </p>
                    </div>
                  );
                })
              ))}

            {ghTab === 'commits' &&
              (loadingCommits ? (
                <p className="p-5 text-xs text-[var(--ink-muted)]">Fetching commits…</p>
              ) : (
                ghCommits.map((c: any) => {
                  const commitHref = safeExternalUrl(c.url);
                  return (
                    <div key={c.sha} className="px-5 py-3.5 hover:bg-[var(--bg-hover)]">
                      {commitHref ? (
                        <a
                          href={commitHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[13.5px] font-medium text-[var(--ink-primary)] hover:text-[var(--accent)]"
                        >
                          <span className="font-mono text-[var(--accent)] mr-2 tabular-nums">{c.sha}</span>
                          {c.message}
                        </a>
                      ) : (
                        <span className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                          <span className="font-mono text-[var(--accent)] mr-2 tabular-nums">{c.sha}</span>
                          {c.message}
                        </span>
                      )}
                      <p className="text-xs text-[var(--ink-muted)] tabular-nums mt-0.5">
                        {c.author} on {new Date(c.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  );
                })
              ))}
          </div>
        </div>
      )}

      {/* New Task Modal */}
      {showNewTask && (
        <div
          className="fixed inset-0 z-50 bg-[var(--bg-overlay)] flex items-center justify-center p-4"
          onClick={() => setShowNewTask(false)}
        >
          <div
            className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg shadow-[var(--shadow-pop)] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-[var(--ink-primary)]">New task</h2>
              <button
                onClick={() => setShowNewTask(false)}
                aria-label="Close modal"
                className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-4 h-4" />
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
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                  Title
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Implement OAuth callback"
                  className="input-field w-full px-3 py-2 text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="input-field w-full px-3 py-2 text-[13.5px]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')}
                    className="input-field w-full px-2.5 py-2 text-xs"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Assignee
                  </label>
                  <select
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                    className="input-field w-full px-2.5 py-2 text-xs"
                  >
                    <option value="">Unassigned</option>
                    {members.map((m) => {
                      const uid = m._id || m.id;
                      return (
                        <option key={uid} value={uid}>
                          {m.name}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                    Due date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="input-field w-full px-2 py-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                  Labels
                </label>
                {newTaskLabels.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {newTaskLabels.map((lbl) => (
                      <span
                        key={lbl}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border ${getLabelStyle(lbl)}`}
                      >
                        {lbl}
                        <button
                          type="button"
                          onClick={() => setNewTaskLabels((prev) => prev.filter((item) => item !== lbl))}
                          aria-label={`Remove label ${lbl}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    value={newTaskLabelInput}
                    onChange={(e) => setNewTaskLabelInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addLabelToNewTask(newTaskLabelInput);
                      }
                    }}
                    maxLength={24}
                    placeholder="Add label and press Enter"
                    className="input-field flex-1 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => addLabelToNewTask(newTaskLabelInput)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {PRESET_LABELS.filter((p) => !newTaskLabels.includes(p)).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => addLabelToNewTask(preset)}
                      className="px-2 py-0.5 text-[10.5px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] bg-[var(--bg-inset)] border border-[var(--border-subtle)] rounded"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewTask(false)}
                  className="btn-secondary px-3.5 py-2 text-xs"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary px-4 py-2 text-xs">
                  Create task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Right Slide-Over Task Detail Drawer */}
      {selectedTask && (
        <div
          className="fixed inset-0 z-50 bg-[var(--bg-overlay)] flex justify-end"
          onClick={() => setSelectedTask(null)}
        >
          <div
            role="dialog"
            aria-label={selectedTask.title}
            className="w-full max-w-lg bg-[var(--bg-surface)] border-l border-[var(--border-subtle)] shadow-[var(--shadow-pop)] h-full flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h2 className="text-[17px] font-semibold text-[var(--ink-primary)] leading-snug">
                  {selectedTask.title}
                </h2>
                {safeExternalUrl(selectedTask.githubIssueUrl) && (
                  <a
                    href={safeExternalUrl(selectedTask.githubIssueUrl)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-mono text-[var(--accent)] hover:underline mt-1"
                  >
                    GitHub issue #{selectedTask.githubIssueNumber} <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => deleteTaskMutation.mutate(selectedTask._id)}
                  className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--danger)] rounded hover:bg-[var(--bg-hover)]"
                  title="Delete task"
                  aria-label="Delete task"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setSelectedTask(null)}
                  aria-label="Close drawer"
                  className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] rounded hover:bg-[var(--bg-hover)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--ink-muted)] mb-1">
                    Status
                  </label>
                  <select
                    value={selectedTask.status}
                    onChange={(e) =>
                      moveTaskMutation.mutate({
                        taskId: selectedTask._id,
                        status: e.target.value as Task['status'],
                      })
                    }
                    className="input-field w-full px-2 py-1.5 text-xs"
                  >
                    <option value="todo">To do</option>
                    <option value="in-progress">In progress</option>
                    <option value="review">Review</option>
                    <option value="done">Done</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--ink-muted)] mb-1">
                    Priority
                  </label>
                  <select
                    value={selectedTask.priority}
                    onChange={(e) =>
                      updateTaskMutation.mutate({
                        taskId: selectedTask._id,
                        payload: { priority: e.target.value },
                      })
                    }
                    className="input-field w-full px-2 py-1.5 text-xs"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--ink-muted)] mb-1">
                    Assignee
                  </label>
                  <select
                    value={(selectedTask.assigneeId as any)?._id || selectedTask.assigneeId?.id || ''}
                    onChange={(e) =>
                      updateTaskMutation.mutate({
                        taskId: selectedTask._id,
                        payload: { assigneeId: e.target.value || null },
                      })
                    }
                    className="input-field w-full px-2 py-1.5 text-xs"
                  >
                    <option value="">Unassigned</option>
                    {members.map((m) => {
                      const uid = m._id || m.id;
                      return (
                        <option key={uid} value={uid}>
                          {m.name}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--ink-muted)] mb-1">
                    Due date
                  </label>
                  <input
                    type="date"
                    value={selectedTask.dueDate ? selectedTask.dueDate.slice(0, 10) : ''}
                    onChange={(e) =>
                      updateTaskMutation.mutate({
                        taskId: selectedTask._id,
                        payload: { dueDate: e.target.value || null },
                      })
                    }
                    className="input-field w-full px-2 py-1.5 text-xs"
                  />
                </div>
              </div>

              <p className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed">
                {selectedTask.description || 'No description provided.'}
              </p>

              {/* Labels */}
              <div className="border-t border-[var(--border-subtle)] pt-5">
                <h3 className="text-xs font-semibold text-[var(--ink-secondary)] inline-flex items-center gap-1.5 mb-2.5">
                  <Tag className="w-3.5 h-3.5" /> Labels
                </h3>
                {(selectedTask.labels || []).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    {(selectedTask.labels || []).map((lbl) => (
                      <span
                        key={lbl}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border ${getLabelStyle(lbl)}`}
                      >
                        {lbl}
                        <button
                          type="button"
                          onClick={() => removeLabelFromSelected(lbl)}
                          aria-label={`Remove label ${lbl}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addLabelToSelected(detailLabelInput);
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={detailLabelInput}
                    onChange={(e) => setDetailLabelInput(e.target.value)}
                    maxLength={24}
                    placeholder="Add label…"
                    className="input-field flex-1 px-2.5 py-1.5 text-xs"
                  />
                  <button type="submit" className="btn-secondary px-3 py-1.5 text-xs">
                    Add
                  </button>
                </form>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {PRESET_LABELS.filter((p) => !(selectedTask.labels || []).includes(p)).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => addLabelToSelected(preset)}
                      className="px-2 py-0.5 text-[10.5px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] bg-[var(--bg-inset)] border border-[var(--border-subtle)] rounded"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Subtasks */}
              <div className="border-t border-[var(--border-subtle)] pt-5">
                {(() => {
                  const list = selectedTask.subtasks || [];
                  const doneCount = list.filter((s) => s.completed).length;
                  const pct = list.length > 0 ? Math.round((doneCount / list.length) * 100) : 0;
                  return (
                    <>
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-xs font-semibold text-[var(--ink-secondary)] inline-flex items-center gap-1.5">
                          <CheckSquare className="w-3.5 h-3.5" /> Subtasks
                        </h3>
                        {list.length > 0 && (
                          <span className="text-xs text-[var(--ink-muted)] tabular-nums">
                            {doneCount}/{list.length} ({pct}%)
                          </span>
                        )}
                      </div>
                      {list.length > 0 && (
                        <div className="h-1.5 bg-[var(--bg-shell)] rounded-full overflow-hidden mb-3">
                          <div
                            className="h-full bg-[var(--accent)] transition-all duration-200"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      )}
                      <div className="space-y-1.5 mb-2.5">
                        {list.map((sub, idx) => (
                          <div
                            key={sub._id || `${sub.title}-${idx}`}
                            className="flex items-center justify-between gap-2 bg-[var(--bg-inset)] border border-[var(--border-subtle)] rounded-md px-3 py-2"
                          >
                            <button
                              type="button"
                              onClick={() => toggleSubtaskOnSelected(idx)}
                              className="flex items-center gap-2 min-w-0 text-left flex-1"
                            >
                              {sub.completed ? (
                                <CheckSquare className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                              ) : (
                                <Square className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0" />
                              )}
                              <span
                                className={`text-[12.5px] truncate ${
                                  sub.completed
                                    ? 'line-through text-[var(--ink-muted)]'
                                    : 'text-[var(--ink-primary)]'
                                }`}
                              >
                                {sub.title}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteSubtaskFromSelected(idx)}
                              aria-label="Delete subtask"
                              className="text-[var(--ink-muted)] hover:text-[var(--danger)] p-0.5 shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          addSubtaskToSelected();
                        }}
                        className="flex gap-2"
                      >
                        <input
                          value={newSubtaskTitle}
                          onChange={(e) => setNewSubtaskTitle(e.target.value)}
                          maxLength={140}
                          placeholder="Add a subtask…"
                          className="input-field flex-1 px-2.5 py-1.5 text-xs"
                        />
                        <button type="submit" className="btn-secondary px-3 py-1.5 text-xs">
                          Add
                        </button>
                      </form>
                    </>
                  );
                })()}
              </div>

              {/* Comments */}
              <div className="border-t border-[var(--border-subtle)] pt-5">
                <h3 className="text-xs font-semibold text-[var(--ink-secondary)] inline-flex items-center gap-1.5 mb-3">
                  <MessageSquare className="w-3.5 h-3.5" /> Comments
                </h3>
                <div className="space-y-2.5 mb-4">
                  {(taskDetails?.comments || []).map((c: any) => (
                    <div
                      key={c._id}
                      className="bg-[var(--bg-inset)] border border-[var(--border-subtle)] rounded-md p-3"
                    >
                      <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] mb-1">
                        <span className="inline-flex items-center gap-2 font-medium text-[var(--ink-primary)]">
                          <UserAvatar user={c.userId} size={18} />
                          {c.userId?.name || 'User'}
                        </span>
                        <span className="tabular-nums text-[11px]">
                          {new Date(c.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                      <p className="text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">
                        {c.content}
                      </p>
                    </div>
                  ))}
                  {(taskDetails?.comments || []).length === 0 && (
                    <p className="text-xs text-[var(--ink-muted)]">No comments yet.</p>
                  )}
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
                    placeholder="Write a comment…"
                    className="input-field flex-1 px-3 py-2 text-xs"
                  />
                  <button type="submit" className="btn-primary px-3.5 py-2 text-xs">
                    Post
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
