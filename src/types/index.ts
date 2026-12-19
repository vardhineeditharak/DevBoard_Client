export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  roleTitle?: string;
  onboardingCompleted?: boolean;
}

export type WorkspaceRole = 'owner' | 'admin' | 'maintainer' | 'developer' | 'member' | 'viewer';

export interface Workspace {
  _id: string;
  name: string;
  description?: string;
  owner: User | string;
  members: Array<{ user: User; role: WorkspaceRole }>;
  myRole?: WorkspaceRole;
  createdAt: string;
}

export interface GitHubRepository {
  _id: string;
  projectId: string | { _id: string; name: string; status: string };
  workspaceId: string;
  owner: string;
  repo: string;
  fullName: string;
  description: string;
  url: string;
  stars: number;
  forks: number;
  openIssuesCount: number;
  language: string;
  defaultBranch: string;
  syncedAt: string;
}

export interface Project {
  _id: string;
  name: string;
  description: string;
  workspaceId: string;
  status: 'planning' | 'active' | 'completed' | 'archived';
  repoFullName?: string;
  color: string;
  taskCount?: number;
  completedTaskCount?: number;
  progress?: number;
  githubRepo?: GitHubRepository | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskSubtask {
  _id?: string;
  title: string;
  completed: boolean;
}

export interface Task {
  _id: string;
  title: string;
  description: string;
  projectId: string | { _id: string; name: string; color?: string };
  workspaceId: string;
  assigneeId?: User | null;
  status: 'todo' | 'in-progress' | 'review' | 'done';
  priority: 'low' | 'medium' | 'high';
  dueDate?: string | null;
  order: number;
  labels?: string[];
  subtasks?: TaskSubtask[];
  githubIssueNumber?: number | null;
  githubIssueUrl?: string;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  type: 'task_assigned' | 'task_completed' | 'comment_added' | 'workspace_added' | 'role_updated';
  message: string;
  link: string;
  read: boolean;
  actorId?: { _id?: string; name: string; avatar?: string } | null;
  createdAt: string;
}

export interface Activity {
  _id: string;
  type: string;
  message: string;
  createdAt: string;
  userId?: { name: string };
}
