import React, { useMemo, useState } from 'react';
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
  FolderPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import { safeExternalUrl } from '../lib/url';
import { getSafeErrorMessage } from '../lib/errors';
import { useWorkspace } from '../context/WorkspaceContext';
import type { GitHubRepository, Workspace } from '../types';

interface ExtractedPayload {
  repository: {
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
  };
  issues: any[];
  pulls: any[];
  commits: any[];
}

export function GitHubPage() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId } = useWorkspace();
  const [sourceMode, setSourceMode] = useState<'url' | 'user'>('url');
  const [repoUrl, setRepoUrl] = useState('');
  const [username, setUsername] = useState('');
  const [userRepos, setUserRepos] = useState<any[]>([]);
  const [selectedRepo, setSelectedRepo] = useState<GitHubRepository | null>(null);
  const [extracted, setExtracted] = useState<ExtractedPayload | null>(null);
  const [activeTab, setActiveTab] = useState<'pulls' | 'issues' | 'commits'>('pulls');
  const [stateFilter, setStateFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [itemSearch, setItemSearch] = useState('');

  const { data: workspaces = [] } = useQuery<Workspace[]>({
    queryKey: ['workspaces'],
    queryFn: async () => {
      const { data } = await api.get('/workspaces');
      return data.data;
    },
  });

  const { data: repos = [] } = useQuery<GitHubRepository[]>({
    queryKey: ['github-repos', activeWorkspaceId],
    enabled: Boolean(activeWorkspaceId),
    queryFn: async () => {
      const { data } = await api.get('/github/repositories', {
        params: { workspaceId: activeWorkspaceId },
      });
      return data.data;
    },
  });

  const extractMutation = useMutation({
    mutationFn: async (urlToExtract: string) => {
      const { data } = await api.post('/github/extract', { repoUrl: urlToExtract });
      return data.data as ExtractedPayload;
    },
    onSuccess: (data) => {
      setExtracted(data);
      setSelectedRepo(null);
      setStateFilter('all');
      setItemSearch('');
      toast.success(
        `Extracted ${data.pulls.length} PRs and ${data.issues.length} issues from ${data.repository.fullName}`
      );
    },
    onError: (err) => toast.error(getSafeErrorMessage(err, 'Could not extract repository data')),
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
      setExtracted(null);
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
      queryClient.invalidateQueries({ queryKey: ['repo-issues', res.data.data._id] });
      queryClient.invalidateQueries({ queryKey: ['repo-pulls', res.data.data._id] });
      queryClient.invalidateQueries({ queryKey: ['repo-commits', res.data.data._id] });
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

  const { data: repoIssues = [], isFetching: loadingIssues } = useQuery({
    queryKey: ['repo-issues', selectedRepo?._id],
    enabled: Boolean(selectedRepo?._id),
    queryFn: async () => {
      const { data } = await api.get(`/github/repositories/${selectedRepo!._id}/issues`);
      return data.data;
    },
  });

  const { data: repoPulls = [], isFetching: loadingPulls } = useQuery({
    queryKey: ['repo-pulls', selectedRepo?._id],
    enabled: Boolean(selectedRepo?._id),
    queryFn: async () => {
      const { data } = await api.get(`/github/repositories/${selectedRepo!._id}/pulls`);
      return data.data;
    },
  });

  const { data: repoCommits = [], isFetching: loadingCommits } = useQuery({
    queryKey: ['repo-commits', selectedRepo?._id],
    enabled: Boolean(selectedRepo?._id),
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
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'GitHub user not found'));
    }
  };

  const activeRepoMeta = selectedRepo || extracted?.repository || null;
  const rawIssues = selectedRepo ? repoIssues : extracted?.issues || [];
  const rawPulls = selectedRepo ? repoPulls : extracted?.pulls || [];
  const rawCommits = selectedRepo ? repoCommits : extracted?.commits || [];

  const filteredIssues = useMemo(() => {
    return rawIssues.filter((issue: any) => {
      if (stateFilter !== 'all' && issue.state !== stateFilter) return false;
      if (itemSearch.trim()) {
        const q = itemSearch.toLowerCase();
        return (
          issue.title.toLowerCase().includes(q) ||
          String(issue.number).includes(q) ||
          issue.author?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rawIssues, stateFilter, itemSearch]);

  const filteredPulls = useMemo(() => {
    return rawPulls.filter((pr: any) => {
      if (stateFilter !== 'all' && pr.state !== stateFilter) return false;
      if (itemSearch.trim()) {
        const q = itemSearch.toLowerCase();
        return (
          pr.title.toLowerCase().includes(q) ||
          String(pr.number).includes(q) ||
          pr.author?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rawPulls, stateFilter, itemSearch]);

  const alreadyImportedMatch = activeRepoMeta
    ? repos.find((r) => r.fullName.toLowerCase() === activeRepoMeta.fullName.toLowerCase())
    : null;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-[30px] font-semibold tracking-[-0.03em] leading-[1.1] text-[var(--ink-primary)]">
          GitHub
        </h1>
        <p className="text-[13.5px] text-[var(--ink-muted)] mt-1.5">
          Extract pull requests, issues, and commits from any public repository or manage mirrors.
        </p>
      </div>

      {/* Unified Command Bar */}
      <div className="sheet overflow-hidden">
        <div className="px-5 flex gap-5 border-b border-[var(--border-subtle)] bg-[var(--bg-inset)]">
          <button
            type="button"
            onClick={() => setSourceMode('url')}
            className={`py-2.5 text-xs font-medium border-b-2 -mb-px transition-colors ${
              sourceMode === 'url'
                ? 'border-[var(--accent)] text-[var(--ink-primary)]'
                : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            By repository URL
          </button>
          <button
            type="button"
            onClick={() => setSourceMode('user')}
            className={`py-2.5 text-xs font-medium border-b-2 -mb-px transition-colors ${
              sourceMode === 'user'
                ? 'border-[var(--accent)] text-[var(--ink-primary)]'
                : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            Browse by username
          </button>
        </div>

        {sourceMode === 'url' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (repoUrl.trim()) extractMutation.mutate(repoUrl.trim());
            }}
            className="p-4 flex flex-wrap items-center gap-2.5"
          >
            <input
              id="gh-repo-url"
              aria-label="GitHub repository URL"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/facebook/react or owner/repo"
              className="input-field flex-1 min-w-[220px] px-3.5 py-2 text-[13.5px] font-mono"
            />
            <button
              type="submit"
              disabled={extractMutation.isPending || !repoUrl.trim()}
              className="btn-primary px-4 py-2 text-[13px] inline-flex items-center gap-2"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              {extractMutation.isPending ? 'Extracting…' : 'Extract'}
            </button>
            <button
              type="button"
              disabled={importMutation.isPending || !repoUrl.trim()}
              onClick={() => repoUrl.trim() && importMutation.mutate(repoUrl.trim())}
              className="btn-secondary px-3.5 py-2 text-[13px] inline-flex items-center gap-2"
            >
              <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
              {importMutation.isPending ? 'Saving…' : 'Import'}
            </button>
          </form>
        ) : (
          <div className="p-4 space-y-3">
            <form onSubmit={handleUserSearch} className="flex gap-2.5">
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="GitHub username (e.g. vercel)"
                className="input-field flex-1 px-3.5 py-2 text-[13.5px]"
              />
              <button type="submit" className="btn-primary px-4 py-2 text-[13px] inline-flex items-center gap-2">
                <Search className="w-3.5 h-3.5" /> Lookup
              </button>
            </form>
            {userRepos.length > 0 && (
              <div className="max-h-40 overflow-y-auto divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-md">
                {userRepos.map((r) => (
                  <div
                    key={r.fullName}
                    className="flex items-center justify-between px-3 py-2 text-xs gap-2 hover:bg-[var(--bg-hover)]"
                  >
                    <span className="text-[var(--ink-primary)] font-mono truncate">{r.fullName}</span>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => extractMutation.mutate(r.fullName)}
                        className="text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] font-medium"
                      >
                        Extract
                      </button>
                      <button
                        type="button"
                        onClick={() => importMutation.mutate(r.fullName)}
                        className="text-[var(--accent)] hover:underline font-medium"
                      >
                        Import
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Split Inspector Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Repo Ledger */}
        <div className="lg:col-span-4 space-y-2">
          <h2 className="text-xs font-semibold text-[var(--ink-secondary)] px-1 mb-2">
            Saved mirrors ({repos.length})
          </h2>
          <div className="sheet divide-y divide-[var(--border-subtle)] overflow-hidden">
            {repos.length === 0 ? (
              <p className="p-5 text-xs text-[var(--ink-muted)]">No repositories imported yet.</p>
            ) : (
              repos.map((r) => {
                const active = selectedRepo?._id === r._id;
                return (
                  <button
                    key={r._id}
                    onClick={() => {
                      setSelectedRepo(r);
                      setExtracted(null);
                    }}
                    className={`relative w-full text-left px-4 py-3.5 transition-colors ${
                      active ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {active && (
                      <span
                        className="absolute left-0 top-0 bottom-0 w-[2.5px] bg-[var(--accent)]"
                        aria-hidden="true"
                      />
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[var(--ink-primary)] font-mono truncate">
                        {r.fullName}
                      </span>
                      <span className="text-[11px] text-[var(--ink-muted)] shrink-0">
                        {r.language}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--ink-muted)] mt-1 line-clamp-1">
                      {r.description || 'Public GitHub repository'}
                    </p>
                    <div className="flex items-center gap-3.5 mt-2 text-[11px] text-[var(--ink-secondary)] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-3 h-3 text-[var(--warn)]" /> {r.stars.toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <GitFork className="w-3 h-3 text-[var(--ink-muted)]" /> {r.forks.toLocaleString()}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Inspector Sheet */}
        <div className="lg:col-span-8 sheet overflow-hidden">
          {!activeRepoMeta ? (
            <div className="h-80 flex flex-col items-center justify-center text-center px-6">
              <GitBranch className="w-6 h-6 text-[var(--ink-muted)] mb-2.5" strokeWidth={1.5} />
              <p className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                Select a repository to inspect
              </p>
              <p className="text-xs text-[var(--ink-muted)] mt-1 max-w-xs">
                Paste any public GitHub URL above or choose a saved mirror from the left rail.
              </p>
            </div>
          ) : (
            <div>
              {/* Header */}
              <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-[var(--ink-primary)] font-mono">
                      {activeRepoMeta.fullName}
                    </h3>
                    {safeExternalUrl(activeRepoMeta.url) && (
                      <a
                        href={safeExternalUrl(activeRepoMeta.url)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                        aria-label="Open on GitHub"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <span className="text-xs text-[var(--ink-muted)]">{activeRepoMeta.language}</span>
                  </div>
                  <p className="text-xs text-[var(--ink-secondary)] mt-1">
                    {activeRepoMeta.description || 'No description'}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-[11.5px] text-[var(--ink-muted)] tabular-nums mt-2">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3 h-3 text-[var(--warn)]" /> {activeRepoMeta.stars.toLocaleString()} stars
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <GitFork className="w-3 h-3" /> {activeRepoMeta.forks.toLocaleString()} forks
                    </span>
                    <span>Branch: {activeRepoMeta.defaultBranch}</span>
                    {selectedRepo && (
                      <span>
                        Synced{' '}
                        {new Date(selectedRepo.syncedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    )}
                  </div>
                </div>

                {selectedRepo ? (
                  <button
                    onClick={() => syncMutation.mutate(selectedRepo._id)}
                    disabled={syncMutation.isPending}
                    className="btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                ) : alreadyImportedMatch ? (
                  <button
                    onClick={() => {
                      setSelectedRepo(alreadyImportedMatch);
                      setExtracted(null);
                    }}
                    className="btn-secondary px-3 py-1.5 text-xs text-[var(--ok)]"
                  >
                    Open saved repo
                  </button>
                ) : (
                  <button
                    onClick={() => importMutation.mutate(activeRepoMeta.fullName)}
                    disabled={importMutation.isPending}
                    className="btn-primary px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    Save to workspace
                  </button>
                )}
              </div>

              {/* Tabs & Filters */}
              <div className="px-5 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-5 overflow-x-auto max-w-full">
                  {[
                    { id: 'pulls', label: `Pull requests (${rawPulls.length})`, icon: GitPullRequest },
                    { id: 'issues', label: `Issues (${rawIssues.length})`, icon: AlertCircle },
                    { id: 'commits', label: `Commits (${rawCommits.length})`, icon: GitCommit },
                  ].map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setActiveTab(t.id as any)}
                        className={`py-1.5 text-xs font-medium inline-flex items-center gap-1.5 border-b-2 -mb-[11px] whitespace-nowrap transition-colors ${
                          activeTab === t.id
                            ? 'border-[var(--accent)] text-[var(--ink-primary)]'
                            : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" /> {t.label}
                      </button>
                    );
                  })}
                </div>

                {activeTab !== 'commits' && (
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <input
                      value={itemSearch}
                      aria-label="Filter issues or pull requests"
                      onChange={(e) => setItemSearch(e.target.value)}
                      placeholder="Filter # or title…"
                      className="input-field px-2.5 py-1 text-xs flex-1 sm:w-40"
                    />
                    <select
                      aria-label="Filter state"
                      value={stateFilter}
                      onChange={(e) => setStateFilter(e.target.value as 'all' | 'open' | 'closed')}
                      className="input-field px-2 py-1 text-xs"
                    >
                      <option value="all">All</option>
                      <option value="open">Open</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Rows */}
              <div className="divide-y divide-[var(--border-subtle)] max-h-[460px] overflow-y-auto">
                {activeTab === 'pulls' &&
                  (loadingPulls && selectedRepo ? (
                    <p className="p-5 text-xs text-[var(--ink-muted)]">Fetching pull requests…</p>
                  ) : filteredPulls.length === 0 ? (
                    <p className="p-5 text-xs text-[var(--ink-muted)]">No matching pull requests found.</p>
                  ) : (
                    filteredPulls.map((pr: any) => {
                      const prHref = safeExternalUrl(pr.url);
                      const statusStyle = pr.merged
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/25'
                        : pr.state === 'open'
                        ? 'bg-[var(--ok-soft)] text-[var(--ok)] border-[var(--ok-border)]'
                        : 'bg-[var(--bg-inset)] text-[var(--ink-muted)] border-[var(--border-subtle)]';
                      return (
                        <div
                          key={pr.id}
                          className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[var(--bg-hover)]"
                        >
                          <div className="min-w-0">
                            {prHref ? (
                              <a
                                href={prHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[13.5px] font-medium text-[var(--ink-primary)] hover:text-[var(--accent)] truncate block"
                              >
                                <span className="font-mono text-[var(--ink-muted)] mr-2">#{pr.number}</span>
                                {pr.title}
                              </a>
                            ) : (
                              <span className="text-[13.5px] font-medium text-[var(--ink-primary)] truncate block">
                                <span className="font-mono text-[var(--ink-muted)] mr-2">#{pr.number}</span>
                                {pr.title}
                              </span>
                            )}
                            <p className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                              by {pr.author} on{' '}
                              {new Date(pr.createdAt).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                              })}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 text-[11px] font-medium rounded border capitalize shrink-0 w-fit ${statusStyle}`}
                          >
                            {pr.merged ? 'Merged' : pr.state}
                          </span>
                        </div>
                      );
                    })
                  ))}

                {activeTab === 'issues' &&
                  (loadingIssues && selectedRepo ? (
                    <p className="p-5 text-xs text-[var(--ink-muted)]">Fetching issues…</p>
                  ) : filteredIssues.length === 0 ? (
                    <p className="p-5 text-xs text-[var(--ink-muted)]">No matching issues found.</p>
                  ) : (
                    filteredIssues.map((issue: any) => {
                      const issueHref = safeExternalUrl(issue.url);
                      const statusStyle =
                        issue.state === 'open'
                          ? 'bg-[var(--ok-soft)] text-[var(--ok)] border-[var(--ok-border)]'
                          : 'bg-[var(--bg-inset)] text-[var(--ink-muted)] border-[var(--border-subtle)]';
                      return (
                        <div
                          key={issue.id}
                          className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-[var(--bg-hover)]"
                        >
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
                            <p className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                              Opened by {issue.author} on{' '}
                              {new Date(issue.createdAt).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                              })}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`px-2 py-0.5 text-[11px] font-medium rounded border capitalize ${statusStyle}`}
                            >
                              {issue.state}
                            </span>
                            {selectedRepo && (
                              <button
                                onClick={() => convertIssueMutation.mutate({ repoId: selectedRepo._id, issue })}
                                className="btn-secondary px-2.5 py-1 text-xs inline-flex items-center gap-1"
                              >
                                <PlusCircle className="w-3.5 h-3.5 text-[var(--accent)]" /> Create task
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  ))}

                {activeTab === 'commits' &&
                  (loadingCommits && selectedRepo ? (
                    <p className="p-5 text-xs text-[var(--ink-muted)]">Fetching commits…</p>
                  ) : rawCommits.length === 0 ? (
                    <p className="p-5 text-xs text-[var(--ink-muted)]">No commits found.</p>
                  ) : (
                    rawCommits.map((c: any) => {
                      const commitHref = safeExternalUrl(c.url);
                      return (
                        <div key={c.sha} className="px-5 py-3 hover:bg-[var(--bg-hover)]">
                          {commitHref ? (
                            <a
                              href={commitHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[13.5px] font-medium text-[var(--ink-primary)] hover:text-[var(--accent)]"
                            >
                              <span className="font-mono text-[var(--accent)] mr-2 tabular-nums">
                                {c.sha}
                              </span>
                              {c.message}
                            </a>
                          ) : (
                            <span className="text-[13.5px] font-medium text-[var(--ink-primary)]">
                              <span className="font-mono text-[var(--accent)] mr-2 tabular-nums">
                                {c.sha}
                              </span>
                              {c.message}
                            </span>
                          )}
                          <p className="text-xs text-[var(--ink-muted)] tabular-nums mt-0.5">
                            {c.author} on{' '}
                            {new Date(c.date).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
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
