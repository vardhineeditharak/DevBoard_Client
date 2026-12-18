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
import type { GitHubRepository, Workspace } from '../types';

export function GitHubPage() {
  const queryClient = useQueryClient();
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
    queryKey: ['github-repos'],
    queryFn: async () => {
      const { data } = await api.get('/github/repositories');
      return data.data;
    },
  });

  const importMutation = useMutation({
    mutationFn: async (urlToImport: string) => {
      const wsId = workspaces[0]?._id;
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
    onError: (err: any) => toast.error(err.response?.data?.message || err.message),
  });

  const syncMutation = useMutation({
    mutationFn: (id: string) => api.post(`/github/repositories/${id}/sync`),
    onSuccess: (res) => {
      toast.success('Repository synchronized');
      setSelectedRepo(res.data.data);
      queryClient.invalidateQueries({ queryKey: ['github-repos'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Sync failed'),
  });

  const convertIssueMutation = useMutation({
    mutationFn: ({ repoId, issue }: { repoId: string; issue: any }) =>
      api.post(`/github/repositories/${repoId}/convert-issue`, {
        title: issue.title,
        body: issue.body,
        issueNumber: issue.number,
        issueUrl: issue.url,
      }),
    onSuccess: () => {
      toast.success('Issue converted to DevBoard task');
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to convert issue'),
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
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-white">GitHub Repositories</h1>
        <p className="text-sm text-gray-400 mt-0.5">
          Import public repositories, inspect issues/PRs/commits, and convert issues into tasks.
        </p>
      </div>

      {/* Import by URL + Search by Username */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (repoUrl.trim()) importMutation.mutate(repoUrl.trim());
          }}
          className="bg-[#151A26] border border-[#1E2536] rounded-xl p-5 space-y-3"
        >
          <h2 className="text-sm font-semibold text-white">Import by Repository URL</h2>
          <div className="flex gap-2">
            <input
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/facebook/react or facebook/react"
              className="flex-1 bg-[#0B0E14] border border-[#1E2536] rounded-lg px-3 py-2 text-sm text-white"
            />
            <button
              type="submit"
              disabled={importMutation.isPending}
              className="px-4 py-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium rounded-lg"
            >
              {importMutation.isPending ? 'Importing...' : 'Import'}
            </button>
          </div>
        </form>

        <form
          onSubmit={handleUserSearch}
          className="bg-[#151A26] border border-[#1E2536] rounded-xl p-5 space-y-3"
        >
          <h2 className="text-sm font-semibold text-white">Browse by GitHub Username</h2>
          <div className="flex gap-2">
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. vercel"
              className="flex-1 bg-[#0B0E14] border border-[#1E2536] rounded-lg px-3 py-2 text-sm text-white"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#1E2536] hover:bg-[#273047] text-white text-sm font-medium rounded-lg flex items-center gap-1.5"
            >
              <Search className="w-4 h-4" /> Search
            </button>
          </div>
          {userRepos.length > 0 && (
            <div className="max-h-40 overflow-y-auto space-y-1.5 pt-2">
              {userRepos.map((r) => (
                <div
                  key={r.fullName}
                  className="flex items-center justify-between bg-[#0F131C] px-3 py-2 rounded-lg text-xs"
                >
                  <span className="text-gray-200 font-medium">{r.fullName}</span>
                  <button
                    type="button"
                    onClick={() => importMutation.mutate(r.fullName)}
                    className="text-indigo-400 hover:underline font-medium"
                  >
                    Import
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>

      {/* Imported Repositories + Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-gray-300">Imported Repositories ({repos.length})</h2>
          {repos.map((r) => (
            <button
              key={r._id}
              onClick={() => setSelectedRepo(r)}
              className={`w-full text-left p-4 rounded-xl border transition-colors ${
                selectedRepo?._id === r._id
                  ? 'bg-[#171E30] border-[#4F46E5]'
                  : 'bg-[#151A26] border-[#1E2536] hover:border-[#2C3650]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">{r.fullName}</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#0F131C] text-gray-300">
                  {r.language}
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-1 line-clamp-2">{r.description}</p>
              <div className="flex items-center gap-4 mt-3 text-xs text-gray-400">
                <span className="flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-amber-400" /> {r.stars.toLocaleString()}
                </span>
                <span className="flex items-center gap-1">
                  <GitFork className="w-3.5 h-3.5" /> {r.forks.toLocaleString()}
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Repository Activity Panel */}
        <div className="lg:col-span-2 bg-[#151A26] border border-[#1E2536] rounded-xl p-5">
          {!selectedRepo ? (
            <div className="h-64 flex flex-col items-center justify-center text-gray-400">
              <GitBranch className="w-8 h-8 mb-2 text-gray-500" />
              <p className="text-sm">Select an imported repository to inspect issues, PRs, and commits.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1E2536]">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-semibold text-white">{selectedRepo.fullName}</h3>
                    <a
                      href={selectedRepo.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-gray-400 hover:text-white"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Last synced: {new Date(selectedRepo.syncedAt).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={() => syncMutation.mutate(selectedRepo._id)}
                  disabled={syncMutation.isPending}
                  className="px-3 py-1.5 bg-[#1E2536] hover:bg-[#273047] text-xs font-medium text-white rounded-lg flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>

              {/* Tabs */}
              <div className="flex gap-2">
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
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 ${
                        activeTab === t.id ? 'bg-[#3B49DF] text-white' : 'bg-[#0F131C] text-gray-400 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" /> {t.label}
                    </button>
                  );
                })}
              </div>

              {/* Tab Content */}
              <div className="space-y-2 max-h-[420px] overflow-y-auto">
                {activeTab === 'issues' &&
                  (loadingIssues ? (
                    <p className="text-xs text-gray-400">Loading issues from GitHub...</p>
                  ) : (
                    issues.map((issue: any) => (
                      <div
                        key={issue.id}
                        className="bg-[#0F131C] border border-[#1E2536] rounded-lg p-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <a
                            href={issue.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sm font-medium text-white hover:text-indigo-400 truncate block"
                          >
                            #{issue.number} {issue.title}
                          </a>
                          <p className="text-xs text-gray-400 mt-0.5">Opened by {issue.author}</p>
                        </div>
                        <button
                          onClick={() => convertIssueMutation.mutate({ repoId: selectedRepo._id, issue })}
                          className="px-2.5 py-1.5 bg-[#4F46E5]/20 hover:bg-[#4F46E5]/30 text-indigo-300 text-xs font-medium rounded-lg flex items-center gap-1 shrink-0"
                        >
                          <PlusCircle className="w-3.5 h-3.5" /> Convert to Task
                        </button>
                      </div>
                    ))
                  ))}

                {activeTab === 'pulls' &&
                  (loadingPulls ? (
                    <p className="text-xs text-gray-400">Loading pull requests...</p>
                  ) : (
                    pulls.map((pr: any) => (
                      <div key={pr.id} className="bg-[#0F131C] border border-[#1E2536] rounded-lg p-3">
                        <a
                          href={pr.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-medium text-white hover:text-indigo-400"
                        >
                          #{pr.number} {pr.title}
                        </a>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {pr.merged ? 'Merged' : pr.state} · by {pr.author}
                        </p>
                      </div>
                    ))
                  ))}

                {activeTab === 'commits' &&
                  (loadingCommits ? (
                    <p className="text-xs text-gray-400">Loading commits...</p>
                  ) : (
                    commits.map((c: any) => (
                      <div key={c.sha} className="bg-[#0F131C] border border-[#1E2536] rounded-lg p-3">
                        <a
                          href={c.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-medium text-white hover:text-indigo-400"
                        >
                          <span className="font-mono text-indigo-400 mr-2">{c.sha}</span>
                          {c.message}
                        </a>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {c.author} · {new Date(c.date).toLocaleDateString()}
                        </p>
                      </div>
                    ))
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
