import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  GitBranch,
  Star,
  GitFork,
  RefreshCw,
  ExternalLink,
  PlusCircle,
  GitPullRequest,
  AlertCircle,
  GitCommit,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import { safeExternalUrl } from '../lib/url';
import { getSafeErrorMessage } from '../lib/errors';
import { useWorkspace } from '../context/WorkspaceContext';
import type { GitHubRepository, Workspace } from '../types';

export function GitHubPage() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useWorkspace();
  const [repoUrl, setRepoUrl] = useState('');
  const [username, setUsername] = useState('');
  const [userRepos, setUserRepos] = useState<any[]>([]);
  const [selectedRepo, setSelectedRepo] = useState<GitHubRepository | null>(null);
  const [activeTab, setActiveTab] = useState<'issues' | 'pulls' | 'commits'>('issues');

  const { data: workspaces = [] } = useQuery<Workspace[]>({
    queryKey: ['workspaces'],
    queryFn: async () => {
      const { data } = await api.get('/workspaces');
      return data.data;
    },
  });

  const { data: repos = [] } = useQuery<GitHubRepository[]>({
    queryKey: ['github-repos', activeWorkspaceId],
    queryFn: async () => {
      const { data } = await api.get('/github/repositories', {
        params: { workspaceId: activeWorkspaceId || undefined },
      });
      return data.data;
    },
  });

  const importMutation = useMutation({
    mutationFn: async (urlToImport: string) => {
      const wsId = activeWorkspaceId || workspaces[0]?._id;
      if (!wsId) throw new Error('Create a workspace first');
      return api.post('/github/import', { repoUrl: urlToImport, workspaceId: wsId });
    },
    onSuccess: (res) => {
      toast.success(`Imported ${res.data.data.repository.fullName}`);
      setRepoUrl('');
      queryClient.invalidateQueries({ queryKey: ['github-repos'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      setSelectedRepo(res.data.data.repository);
    },
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Failed to import repository')),
  });

  const syncMutation = useMutation({
    mutationFn: (id: string) => api.post(`/github/repositories/${id}/sync`),
    onSuccess: (res) => {
      toast.success('Repository synchronized');
      setSelectedRepo(res.data.data);
      queryClient.invalidateQueries({ queryKey: ['github-repos'] });
    },
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Sync failed')),
  });

  const convertIssueMutation = useMutation({
    mutationFn: ({ repoId, issue }: { repoId: string; issue: any }) =>
      api.post(`/github/repositories/${repoId}/convert-issue`, {
        issueNumber: issue.number,
      }),
    onSuccess: () => {
      toast.success('Issue added to project board');
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Failed to convert issue')),
  });

  const { data: issues = [], isFetching: loadingIssues } = useQuery({
    queryKey: ['repo-issues', selectedRepo?._id],
    enabled: Boolean(selectedRepo?._id && activeTab === 'issues'),
    queryFn: async () => {
      const { data } = await api.get(`/github/repositories/${selectedRepo!._id}/issues`);
      return data.data;
    },
  });

  const { data: pulls = [], isFetching: loadingPulls } = useQuery({
    queryKey: ['repo-pulls', selectedRepo?._id],
    enabled: Boolean(selectedRepo?._id && activeTab === 'pulls'),
    queryFn: async () => {
      const { data } = await api.get(`/github/repositories/${selectedRepo!._id}/pulls`);
      return data.data;
    },
  });

  const { data: commits = [], isFetching: loadingCommits } = useQuery({
    queryKey: ['repo-commits', selectedRepo?._id],
    enabled: Boolean(selectedRepo?._id && activeTab === 'commits'),
    queryFn: async () => {
      const { data } = await api.get(`/github/repositories/${selectedRepo!._id}/commits`);
      return data.data;
    },
  });

  const handleUserSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    try {
      const { data } = await api.get(`/github/users/${encodeURIComponent(username.trim())}/repos`);
      setUserRepos(data.data);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'GitHub user not found');
    }
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div>
        <h1 className="text-xl font-semibold text-zinc-100 tracking-tight">GitHub Repositories</h1>
        <p className="text-[13px] text-zinc-400 mt-0.5">
          Read-only mirror of public repositories, issues, pull requests, and commits.
        </p>
      </div>

      {/* Import Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (repoUrl.trim()) importMutation.mutate(repoUrl.trim());
          }}
          className="bg-[#13141A] border border-[#22242D] rounded-lg p-4 space-y-2.5"
        >
          <h2 className="text-xs font-medium text-zinc-300">Import by repository URL</h2>
          <div className="flex gap-2">
            <input
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/facebook/react or owner/repo"
              className="flex-1 bg-[#09090B] border border-[#22242D] rounded-md px-3 py-1.5 text-[13px] text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={importMutation.isPending}
              className="btn-press px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-md"
            >
              {importMutation.isPending ? 'Importing...' : 'Import'}
            </button>
          </div>
        </form>

        <form
          onSubmit={handleUserSearch}
          className="bg-[#13141A] border border-[#22242D] rounded-lg p-4 space-y-2.5"
        >
          <h2 className="text-xs font-medium text-zinc-300">Browse by GitHub username</h2>
          <div className="flex gap-2">
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="vercel"
              className="flex-1 bg-[#09090B] border border-[#22242D] rounded-md px-3 py-1.5 text-[13px] text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="btn-press px-3.5 py-1.5 bg-[#191B22] hover:bg-[#22242D] border border-[#22242D] text-zinc-200 text-xs font-medium rounded-md inline-flex items-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" /> Search
            </button>
          </div>
          {userRepos.length > 0 && (
            <div className="max-h-36 overflow-y-auto divide-y divide-[#22242D] border border-[#22242D] rounded-md bg-[#0E0F13]">
              {userRepos.map((r) => (
                <div key={r.fullName} className="flex items-center justify-between px-3 py-2 text-xs">
                  <span className="text-zinc-200 font-mono">{r.fullName}</span>
                  <button
                    type="button"
                    onClick={() => importMutation.mutate(r.fullName)}
                    className="text-blue-400 hover:text-blue-300 font-medium"
                  >
                    Import
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>

      {/* Repo List + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="space-y-2">
          <h2 className="text-xs font-medium text-zinc-400">Imported ({repos.length})</h2>
          {repos.map((r) => (
            <button
              key={r._id}
              onClick={() => setSelectedRepo(r)}
              className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                selectedRepo?._id === r._id
                  ? 'bg-[#171A24] border-blue-500/70'
                  : 'bg-[#13141A] border-[#22242D] hover:border-[#323544]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-zinc-100 font-mono truncate">{r.fullName}</span>
                <span className="text-[11px] px-1.5 py-0.5 rounded bg-[#0E0F13] border border-[#22242D] text-zinc-400">
                  {r.language}
                </span>
              </div>
              <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{r.description}</p>
              <div className="flex items-center gap-4 mt-2.5 text-[11px] text-zinc-400 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Star className="w-3 h-3 text-amber-400" /> {r.stars.toLocaleString()}
                </span>
                <span className="inline-flex items-center gap-1">
                  <GitFork className="w-3 h-3" /> {r.forks.toLocaleString()}
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-2 bg-[#13141A] border border-[#22242D] rounded-lg p-4">
          {!selectedRepo ? (
            <div className="h-64 flex flex-col items-center justify-center text-zinc-500">
              <GitBranch className="w-7 h-7 mb-2 text-zinc-600" />
              <p className="text-xs">Select a repository to inspect issues, pull requests, and commits.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#22242D]">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-zinc-100 font-mono">{selectedRepo.fullName}</h3>
                    {safeExternalUrl(selectedRepo.url) && (
                      <a
                        href={safeExternalUrl(selectedRepo.url)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-zinc-500 hover:text-zinc-200"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500 tabular-nums mt-0.5">
                    Last synced {new Date(selectedRepo.syncedAt).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={() => syncMutation.mutate(selectedRepo._id)}
                  disabled={syncMutation.isPending}
                  className="btn-press px-3 py-1.5 bg-[#191B22] hover:bg-[#22242D] border border-[#22242D] text-xs font-medium text-zinc-200 rounded-md inline-flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>

              <div className="flex gap-1 bg-[#0E0F13] p-0.5 rounded-md border border-[#22242D] w-fit">
                {[
                  { id: 'issues', label: 'Issues', icon: AlertCircle },
                  { id: 'pulls', label: 'Pull Requests', icon: GitPullRequest },
                  { id: 'commits', label: 'Commits', icon: GitCommit },
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setActiveTab(t.id as any)}
                      className={`px-3 py-1 rounded text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                        activeTab === t.id ? 'bg-[#22242D] text-zinc-100' : 'text-zinc-500 hover:text-zinc-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" /> {t.label}
                    </button>
                  );
                })}
              </div>

              <div className="divide-y divide-[#22242D] border border-[#22242D] rounded-md bg-[#0E0F13] max-h-[420px] overflow-y-auto">
                {activeTab === 'issues' &&
                  (loadingIssues ? (
                    <p className="p-4 text-xs text-zinc-500">Fetching issues...</p>
                  ) : issues.length === 0 ? (
                    <p className="p-4 text-xs text-zinc-500">No open issues found.</p>
                  ) : (
                    issues.map((issue: any) => {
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
                          <button
                            onClick={() => convertIssueMutation.mutate({ repoId: selectedRepo._id, issue })}
                            className="btn-press px-2.5 py-1 bg-[#191B22] hover:bg-[#22242D] border border-[#22242D] text-blue-400 text-xs font-medium rounded inline-flex items-center gap-1 shrink-0"
                          >
                            <PlusCircle className="w-3.5 h-3.5" /> Create task
                          </button>
                        </div>
                      );
                    })
                  ))}

                {activeTab === 'pulls' &&
                  (loadingPulls ? (
                    <p className="p-4 text-xs text-zinc-500">Fetching pull requests...</p>
                  ) : (
                    pulls.map((pr: any) => {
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

                {activeTab === 'commits' &&
                  (loadingCommits ? (
                    <p className="p-4 text-xs text-zinc-500">Fetching commits...</p>
                  ) : (
                    commits.map((c: any) => {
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
        </div>
      </div>
    </div>
  );
}
