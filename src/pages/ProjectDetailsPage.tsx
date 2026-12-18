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

  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;

  const priorityColor =
    task.priority === 'high'
      ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
      : task.priority === 'medium'
      ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
      : 'bg-zinc-500/10 text-zinc-400 border-zinc-600/30';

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
      {task.description && <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{task.description}</p>}

      {labels.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {labels.slice(0, 3).map((lbl) => (
            <span
              key={lbl}
              className={`px-1.5 py-0.5 text-[10px] font-medium rounded border ${getLabelStyle(lbl)}`}
            >
              {lbl}
            </span>
          ))}
          {labels.length > 3 && (
            <span className="px-1.5 py-0.5 text-[10px] text-zinc-500 border border-[#22242D] rounded">
              +{labels.length - 3}
            </span>
          )}
        </div>
      )}

      {(task.assigneeId || task.dueDate || subtasks.length > 0) && (
        <div className="mt-3 pt-2 border-t border-[#1D1F27] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {task.dueDate && (
              <span
                className={`inline-flex items-center gap-1 text-[11px] tabular-nums shrink-0 ${
                  isOverdue ? 'text-rose-400' : 'text-zinc-500'
                }`}
              >
                <Calendar className="w-3 h-3" />
                {new Date(task.dueDate).toLocaleDateString()}
              </span>
            )}
            {subtasks.length > 0 && (
              <span
                className={`inline-flex items-center gap-1 text-[11px] tabular-nums shrink-0 ${
                  completedSubtasks === subtasks.length ? 'text-emerald-400' : 'text-zinc-500'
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
              <span className="text-[11px] text-zinc-300 truncate max-w-[120px]">{task.assigneeId.name}</span>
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
      className={`bg-[#13141A] border rounded-lg p-3 flex flex-col min-h-[200px] md:min-h-[440px] transition-colors ${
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
      if (context?.previousProject) {
        queryClient.setQueryData(['project', id], context.previousProject);
      }
      if (context?.previousSelected) {
        setSelectedTask(context.previousSelected);
      }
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
      if (context?.previousProject) {
        queryClient.setQueryData(['project', id], context.previousProject);
      }
      if (context?.previousSelected) {
        setSelectedTask(context.previousSelected);
      }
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
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to delete task'),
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
    return <div className="h-64 bg-[#13141A] border border-[#22242D] rounded-lg animate-pulse" />;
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
    const next = (selectedTask.labels || []).filter((l) => l !== label);
    updateTaskMutation.mutate({
      taskId: selectedTask._id,
      payload: { labels: next },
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
    const next = (selectedTask.subtasks || []).filter((_, i) => i !== index);
    updateTaskMutation.mutate({
      taskId: selectedTask._id,
      payload: { subtasks: next },
    });
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/projects"
            className="text-xs text-zinc-400 hover:text-zinc-200 inline-flex items-center gap-1 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Projects
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold text-white tracking-[-0.02em]">{project?.name}</h1>
            {project?.githubRepo && safeExternalUrl(project.githubRepo.url) && (
              <a
                href={safeExternalUrl(project.githubRepo.url)!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#121216] border border-[#1F1F25] hover:border-[#2C2C35] rounded-md text-xs font-mono text-zinc-300"
              >
                <GitBranch className="w-3.5 h-3.5 text-blue-400" />
                {project.githubRepo.fullName}
                <ExternalLink className="w-3 h-3 text-zinc-500" />
              </a>
            )}
          </div>
          {project?.description && <p className="text-sm text-zinc-400 mt-1.5">{project.description}</p>}
        </div>

        <button
          onClick={() => setShowNewTask(true)}
          className="btn-press px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-[13px] font-medium rounded-md inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          New task
        </button>
      </div>

      {/* View Switcher & Priority Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-0.5 bg-[#13141A] p-0.5 rounded-md border border-[#22242D] overflow-x-auto max-w-full">
          <button
            onClick={() => setView('board')}
            className={`px-2.5 py-1 text-xs font-medium rounded inline-flex items-center gap-1.5 transition-colors ${
              view === 'board' ? 'bg-[#22242D] text-zinc-100' : 'text-zinc-500 hover:text-zinc-200'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" /> Board
          </button>
          <button
            onClick={() => setView('list')}
            className={`px-2.5 py-1 text-xs font-medium rounded inline-flex items-center gap-1.5 transition-colors ${
              view === 'list' ? 'bg-[#22242D] text-zinc-100' : 'text-zinc-500 hover:text-zinc-200'
            }`}
          >
            <ListIcon className="w-3.5 h-3.5" /> List
          </button>
          {project?.githubRepo && (
            <button
              onClick={() => setView('github')}
              className={`px-2.5 py-1 text-xs font-medium rounded inline-flex items-center gap-1.5 transition-colors ${
                view === 'github' ? 'bg-[#22242D] text-zinc-100' : 'text-zinc-500 hover:text-zinc-200'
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
                className="bg-[#13141A] border border-[#22242D] rounded-md px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-blue-500"
              >
                <option value="all">All labels</option>
                {availableLabels.map((lbl) => (
                  <option key={lbl} value={lbl}>
                    {lbl}
                  </option>
                ))}
              </select>
            )}
            <div className="flex items-center gap-0.5 bg-[#13141A] p-0.5 rounded-md border border-[#22242D] overflow-x-auto max-w-full">
              {['all', 'high', 'medium', 'low'].map((p) => (
                <button
                  key={p}
                  onClick={() => setPriorityFilter(p)}
                  className={`px-2.5 py-1 text-xs font-medium rounded capitalize transition-colors ${
                    priorityFilter === p ? 'bg-[#22242D] text-zinc-100' : 'text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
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
        <div className="bg-[#13141A] border border-[#22242D] rounded-lg overflow-x-auto">
          <table className="w-full min-w-[560px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#22242D] text-[11px] font-medium text-zinc-500">
                <th className="py-2.5 px-4">Task</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Priority</th>
                <th className="py-2.5 px-3">Assignee</th>
                <th className="py-2.5 px-4 text-right">Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#22242D] text-[13px]">
              {tasks.map((task) => (
                <tr key={task._id} className="hover:bg-[#171922] transition-colors">
                  <td className="py-2.5 px-4">
                    <button
                      onClick={() => setSelectedTask(task)}
                      className="text-left font-medium text-zinc-100 hover:text-blue-400"
                    >
                      {task.title}
                    </button>
                    {((task.labels && task.labels.length > 0) || (task.subtasks && task.subtasks.length > 0)) && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {(task.labels || []).map((lbl) => (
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
                  </td>
                  <td className="py-2.5 px-3">
                    <select
                      value={task.status}
                      onChange={(e) =>
                        moveTaskMutation.mutate({ taskId: task._id, status: e.target.value as Task['status'] })
                      }
                      className="bg-[#09090B] border border-[#22242D] rounded px-2 py-1 text-xs text-zinc-200"
                    >
                      <option value="todo">To Do</option>
                      <option value="in-progress">In Progress</option>
                      <option value="review">Review</option>
                      <option value="done">Done</option>
                    </select>
                  </td>
                  <td className="py-2.5 px-3 capitalize text-xs text-zinc-300">{task.priority}</td>
                  <td className="py-2.5 px-3 text-xs text-zinc-400">
                    {task.assigneeId ? (
                      <span className="inline-flex items-center gap-2">
                        <UserAvatar user={task.assigneeId} size={20} />
                        {task.assigneeId.name}
                      </span>
                    ) : (
                      'Unassigned'
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-right text-xs text-zinc-500 tabular-nums">
                    {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Embedded GitHub View */}
      {view === 'github' && project?.githubRepo && (
        <div className="bg-[#13141A] border border-[#22242D] rounded-lg p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#22242D]">
            <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400 tabular-nums">
              <span className="font-mono text-sm font-semibold text-zinc-100">
                {project.githubRepo.fullName}
              </span>
              <span className="inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5 text-amber-400" /> {project.githubRepo.stars.toLocaleString()}
              </span>
              <span className="inline-flex items-center gap-1">
                <GitFork className="w-3.5 h-3.5" /> {project.githubRepo.forks.toLocaleString()}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#0E0F13] border border-[#22242D]">
                {project.githubRepo.language}
              </span>
            </div>
            <button
              onClick={() => syncRepoMutation.mutate()}
              disabled={syncRepoMutation.isPending}
              className="btn-press px-3 py-1.5 bg-[#191B22] hover:bg-[#22242D] border border-[#22242D] text-xs font-medium text-zinc-200 rounded-md inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncRepoMutation.isPending ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          <div className="flex gap-1 bg-[#0E0F13] p-0.5 rounded-md border border-[#22242D] w-fit">
            {(['issues', 'pulls', 'commits'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setGhTab(t)}
                className={`px-3 py-1 rounded text-xs font-medium capitalize transition-colors ${
                  ghTab === t ? 'bg-[#22242D] text-zinc-100' : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                {t === 'pulls' ? 'Pull Requests' : t}
              </button>
            ))}
          </div>

          <div className="divide-y divide-[#22242D] border border-[#22242D] rounded-md bg-[#0E0F13] max-h-[420px] overflow-y-auto">
            {ghTab === 'issues' &&
              (loadingIssues ? (
                <p className="p-4 text-xs text-zinc-500">Fetching issues…</p>
              ) : (
                ghIssues.map((issue: any) => {
                  const alreadyLinked = linkedIssueNumbers.has(issue.number);
                  const issueHref = safeExternalUrl(issue.url);
                  return (
                    <div key={issue.id} className="p-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        {issueHref ? (
                          <a
                            href={issueHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[13px] font-medium text-zinc-100 hover:text-blue-400 truncate block"
                          >
                            <span className="font-mono text-zinc-500 mr-1.5">#{issue.number}</span>
                            {issue.title}
                          </a>
                        ) : (
                          <span className="text-[13px] font-medium text-zinc-100 truncate block">
                            <span className="font-mono text-zinc-500 mr-1.5">#{issue.number}</span>
                            {issue.title}
                          </span>
                        )}
                        <p className="text-[11px] text-zinc-500 mt-0.5">Opened by {issue.author}</p>
                      </div>
                      {alreadyLinked ? (
                        <span className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium rounded inline-flex items-center gap-1 shrink-0">
                          <Check className="w-3.5 h-3.5" /> Linked
                        </span>
                      ) : (
                        <button
                          onClick={() => convertIssueMutation.mutate(issue)}
                          className="btn-press px-2.5 py-1 bg-[#191B22] hover:bg-[#22242D] border border-[#22242D] text-blue-400 text-xs font-medium rounded inline-flex items-center gap-1 shrink-0"
                        >
                          <PlusCircle className="w-3.5 h-3.5" /> Create task
                        </button>
                      )}
                    </div>
                  );
                })
              ))}

            {ghTab === 'pulls' &&
              (loadingPulls ? (
                <p className="p-4 text-xs text-zinc-500">Fetching pull requests…</p>
              ) : (
                ghPulls.map((pr: any) => {
                  const prHref = safeExternalUrl(pr.url);
                  return (
                    <div key={pr.id} className="p-3">
                      {prHref ? (
                        <a
                          href={prHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[13px] font-medium text-zinc-100 hover:text-blue-400"
                        >
                          <span className="font-mono text-zinc-500 mr-1.5">#{pr.number}</span>
                          {pr.title}
                        </a>
                      ) : (
                        <span className="text-[13px] font-medium text-zinc-100">
                          <span className="font-mono text-zinc-500 mr-1.5">#{pr.number}</span>
                          {pr.title}
                        </span>
                      )}
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        {pr.merged ? 'Merged' : pr.state} · {pr.author}
                      </p>
                    </div>
                  );
                })
              ))}

            {ghTab === 'commits' &&
              (loadingCommits ? (
                <p className="p-4 text-xs text-zinc-500">Fetching commits…</p>
              ) : (
                ghCommits.map((c: any) => {
                  const commitHref = safeExternalUrl(c.url);
                  return (
                    <div key={c.sha} className="p-3">
                      {commitHref ? (
                        <a
                          href={commitHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[13px] font-medium text-zinc-100 hover:text-blue-400"
                        >
                          <span className="font-mono text-blue-400 mr-2 tabular-nums">{c.sha}</span>
                          {c.message}
                        </a>
                      ) : (
                        <span className="text-[13px] font-medium text-zinc-100">
                          <span className="font-mono text-blue-400 mr-2 tabular-nums">{c.sha}</span>
                          {c.message}
                        </span>
                      )}
                      <p className="text-[11px] text-zinc-500 tabular-nums mt-0.5">
                        {c.author} · {new Date(c.date).toLocaleDateString()}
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
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#13141A] border border-[#22242D] rounded-lg p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-zinc-100">New task</h2>
              <button onClick={() => setShowNewTask(false)} aria-label="Close modal" className="text-zinc-500 hover:text-zinc-200">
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')}
                    className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-2.5 py-2 text-xs text-zinc-100"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Assignee</label>
                  <select
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                    className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-2.5 py-2 text-xs text-zinc-100"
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
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Due date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-2 py-2 text-xs text-zinc-100"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Labels</label>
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
                    className="flex-1 bg-[#09090B] border border-[#22242D] rounded-md px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => addLabelToNewTask(newTaskLabelInput)}
                    className="px-2.5 py-1.5 bg-[#191B22] hover:bg-[#22242D] border border-[#22242D] rounded-md text-xs text-zinc-200"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {PRESET_LABELS.filter((p) => !newTaskLabels.includes(p)).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => addLabelToNewTask(preset)}
                      className="px-1.5 py-0.5 text-[10px] text-zinc-400 hover:text-zinc-100 bg-[#09090B] border border-[#22242D] rounded"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowNewTask(false)} className="px-3 py-1.5 text-xs text-zinc-400">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-press px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-md"
                >
                  Create task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task Details Modal */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#13141A] border border-[#22242D] rounded-lg p-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <h2 className="text-base font-semibold text-zinc-100">{selectedTask.title}</h2>
                {safeExternalUrl(selectedTask.githubIssueUrl) && (
                  <a
                    href={safeExternalUrl(selectedTask.githubIssueUrl)!}
                    target="_blank"
                    rel="noopener noreferrer"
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
                <button onClick={() => setSelectedTask(null)} aria-label="Close modal" className="p-1.5 text-zinc-500 hover:text-zinc-200">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">Status</label>
                <select
                  value={selectedTask.status}
                  onChange={(e) =>
                    moveTaskMutation.mutate({
                      taskId: selectedTask._id,
                      status: e.target.value as Task['status'],
                    })
                  }
                  className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-2 py-1 text-xs text-zinc-200"
                >
                  <option value="todo">To Do</option>
                  <option value="in-progress">In Progress</option>
                  <option value="review">Review</option>
                  <option value="done">Done</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">Priority</label>
                <select
                  value={selectedTask.priority}
                  onChange={(e) =>
                    updateTaskMutation.mutate({
                      taskId: selectedTask._id,
                      payload: { priority: e.target.value },
                    })
                  }
                  className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-2 py-1 text-xs text-zinc-200"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">Assignee</label>
                <select
                  value={(selectedTask.assigneeId as any)?._id || selectedTask.assigneeId?.id || ''}
                  onChange={(e) =>
                    updateTaskMutation.mutate({
                      taskId: selectedTask._id,
                      payload: { assigneeId: e.target.value || null },
                    })
                  }
                  className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-2 py-1 text-xs text-zinc-200"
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
                <label className="block text-[11px] text-zinc-500 mb-1">Due date</label>
                <input
                  type="date"
                  value={selectedTask.dueDate ? selectedTask.dueDate.slice(0, 10) : ''}
                  onChange={(e) =>
                    updateTaskMutation.mutate({
                      taskId: selectedTask._id,
                      payload: { dueDate: e.target.value || null },
                    })
                  }
                  className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-2 py-1 text-xs text-zinc-200"
                />
              </div>
            </div>

            <p className="text-[13px] text-zinc-300 leading-relaxed mb-4">
              {selectedTask.description || 'No description provided.'}
            </p>

            {/* Labels Editor */}
            <div className="border-t border-[#22242D] pt-3.5 mb-4">
              <h3 className="text-xs font-medium text-zinc-400 inline-flex items-center gap-1.5 mb-2.5">
                <Tag className="w-3.5 h-3.5" /> Labels
              </h3>
              <div className="flex flex-wrap gap-1.5 mb-2">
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
                  className="flex-1 bg-[#09090B] border border-[#22242D] rounded-md px-2.5 py-1 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1 bg-[#191B22] hover:bg-[#22242D] border border-[#22242D] rounded-md text-xs text-zinc-200"
                >
                  Add
                </button>
              </form>
              <div className="flex flex-wrap gap-1 mt-2">
                {PRESET_LABELS.filter((p) => !(selectedTask.labels || []).includes(p)).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => addLabelToSelected(preset)}
                    className="px-1.5 py-0.5 text-[10px] text-zinc-400 hover:text-zinc-100 bg-[#09090B] border border-[#22242D] rounded"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Subtasks Checklist */}
            <div className="border-t border-[#22242D] pt-3.5 mb-4">
              {(() => {
                const list = selectedTask.subtasks || [];
                const doneCount = list.filter((s) => s.completed).length;
                const pct = list.length > 0 ? Math.round((doneCount / list.length) * 100) : 0;
                return (
                  <>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-medium text-zinc-400 inline-flex items-center gap-1.5">
                        <CheckSquare className="w-3.5 h-3.5" /> Subtasks
                      </h3>
                      {list.length > 0 && (
                        <span className="text-[11px] text-zinc-500 tabular-nums">
                          {doneCount}/{list.length} ({pct}%)
                        </span>
                      )}
                    </div>
                    {list.length > 0 && (
                      <div className="h-1.5 bg-[#09090B] rounded-full overflow-hidden mb-3">
                        <div
                          className="h-full bg-emerald-500 transition-all duration-200"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                    <div className="space-y-1.5 mb-2.5">
                      {list.map((sub, idx) => (
                        <div
                          key={sub._id || `${sub.title}-${idx}`}
                          className="group flex items-center justify-between gap-2 bg-[#0E0F13] border border-[#22242D] rounded-md px-2.5 py-1.5"
                        >
                          <button
                            type="button"
                            onClick={() => toggleSubtaskOnSelected(idx)}
                            className="flex items-center gap-2 min-w-0 text-left flex-1"
                          >
                            {sub.completed ? (
                              <CheckSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            ) : (
                              <Square className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                            )}
                            <span
                              className={`text-xs truncate ${
                                sub.completed ? 'line-through text-zinc-500' : 'text-zinc-200'
                              }`}
                            >
                              {sub.title}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteSubtaskFromSelected(idx)}
                            aria-label="Delete subtask"
                            className="text-zinc-600 hover:text-rose-400 p-0.5 shrink-0"
                          >
                            <X className="w-3 h-3" />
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
                        className="flex-1 bg-[#09090B] border border-[#22242D] rounded-md px-2.5 py-1 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
                      />
                      <button
                        type="submit"
                        className="px-2.5 py-1 bg-[#191B22] hover:bg-[#22242D] border border-[#22242D] rounded-md text-xs text-zinc-200"
                      >
                        Add
                      </button>
                    </form>
                  </>
                );
              })()}
            </div>

            <div className="border-t border-[#22242D] pt-4">
              <h3 className="text-xs font-medium text-zinc-400 inline-flex items-center gap-1.5 mb-3">
                <MessageSquare className="w-3.5 h-3.5" /> Comments
              </h3>

              <div className="space-y-2 mb-3.5">
                {(taskDetails?.comments || []).map((c: any) => (
                  <div key={c._id} className="bg-[#0E0F13] border border-[#22242D] rounded-md p-2.5">
                    <div className="flex items-center justify-between text-[11px] text-zinc-500 mb-1">
                      <span className="inline-flex items-center gap-1.5 font-medium text-zinc-300">
                        <UserAvatar user={c.userId} size={18} />
                        {c.userId?.name || 'User'}
                      </span>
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
                  placeholder="Write a comment…"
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
