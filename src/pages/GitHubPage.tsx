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
  Sparkles,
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
      toast.success(`Extracted ${data.pulls.length} PRs and ${data.issues.length} issues from ${data.repository.fullName}`);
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
    <div className="space-y-5 max-w-7xl mx-auto">
      <div>
        <h1 className="text-xl font-semibold text-zinc-100 tracking-tight">GitHub Explorer & Sync</h1>
        <p className="text-[13px] text-zinc-400 mt-0.5">
          Paste any public GitHub link to extract Pull Requests, Issues, and Commits, or import it into a project.
        </p>
      </div>

      {/* Extract / Import Bar + Browse by Username */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (repoUrl.trim()) extractMutation.mutate(repoUrl.trim());
          }}
          className="bg-[#13141A] border border-[#22242D] rounded-lg p-4 space-y-2.5"
        >
          <label htmlFor="gh-repo-url" className="block text-xs font-medium text-zinc-300">
            Paste any GitHub repository, issue, or PR link
          </label>
          <input
            id="gh-repo-url"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            placeholder="https://github.com/facebook/react or owner/repo"
            className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-1.5 text-[13px] text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-blue-500"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={extractMutation.isPending || !repoUrl.trim()}
              className="btn-press px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-medium rounded-md inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              {extractMutation.isPending ? 'Extracting…' : 'Extract PRs & Issues'}
            </button>
            <button
              type="button"
              disabled={importMutation.isPending || !repoUrl.trim()}
              onClick={() => repoUrl.trim() && importMutation.mutate(repoUrl.trim())}
              className="btn-press px-3 py-1.5 bg-[#191B22] hover:bg-[#22242D] disabled:opacity-60 border border-[#22242D] text-zinc-200 text-xs font-medium rounded-md inline-flex items-center gap-1.5"
            >
              <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
              {importMutation.isPending ? 'Saving…' : 'Import to workspace'}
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
                <div key={r.fullName} className="flex items-center justify-between px-3 py-2 text-xs gap-2">
                  <span className="text-zinc-200 font-mono truncate">{r.fullName}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => extractMutation.mutate(r.fullName)}
                      className="text-zinc-300 hover:text-white font-medium"
                    >
                      Extract
                    </button>
                    <button
                      type="button"
                      onClick={() => importMutation.mutate(r.fullName)}
                      className="text-blue-400 hover:text-blue-300 font-medium"
                    >
                      Import
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>

      {/* Saved List + Extracted/Selected Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="space-y-2">
          <h2 className="text-xs font-medium text-zinc-400">Workspace repositories ({repos.length})</h2>
          {repos.map((r) => (
            <button
              key={r._id}
              onClick={() => {
                setSelectedRepo(r);
                setExtracted(null);
              }}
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
          {!activeRepoMeta ? (
            <div className="h-72 flex flex-col items-center justify-center text-zinc-500 text-center px-4">
              <GitBranch className="w-7 h-7 mb-2 text-zinc-600" />
              <p className="text-xs">
                Paste any GitHub link above to extract its Pull Requests and Issues, or select a saved repository.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Repo Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#22242D]">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-zinc-100 font-mono">{activeRepoMeta.fullName}</h3>
                    {safeExternalUrl(activeRepoMeta.url) && (
                      <a
                        href={safeExternalUrl(activeRepoMeta.url)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-zinc-500 hover:text-zinc-200"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <span className="text-[11px] px-1.5 py-0.5 rounded bg-[#0E0F13] border border-[#22242D] text-zinc-400">
                      {activeRepoMeta.language}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">{activeRepoMeta.description || 'No description'}</p>
                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-zinc-500 tabular-nums mt-2">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-400" /> {activeRepoMeta.stars.toLocaleString()} stars
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <GitFork className="w-3 h-3" /> {activeRepoMeta.forks.toLocaleString()} forks
                    </span>
                    <span>Branch: {activeRepoMeta.defaultBranch}</span>
                    {selectedRepo && <span>Synced {new Date(selectedRepo.syncedAt).toLocaleString()}</span>}
                  </div>
                </div>

                {selectedRepo ? (
                  <button
                    onClick={() => syncMutation.mutate(selectedRepo._id)}
                    disabled={syncMutation.isPending}
                    className="btn-press px-3 py-1.5 bg-[#191B22] hover:bg-[#22242D] border border-[#22242D] text-xs font-medium text-zinc-200 rounded-md inline-flex items-center gap-1.5"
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
                    className="btn-press px-3 py-1.5 bg-[#191B22] hover:bg-[#22242D] border border-[#22242D] text-xs font-medium text-emerald-400 rounded-md"
                  >
                    Open saved repo
                  </button>
                ) : (
                  <button
                    onClick={() => importMutation.mutate(activeRepoMeta.fullName)}
                    disabled={importMutation.isPending}
                    className="btn-press px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-md inline-flex items-center gap-1.5"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    Save to workspace
                  </button>
                )}
              </div>

              {/* Tabs + Filters */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-1 bg-[#0E0F13] p-0.5 rounded-md border border-[#22242D] overflow-x-auto max-w-full">
                  {[
                    { id: 'pulls', label: `Pull Requests (${rawPulls.length})`, icon: GitPullRequest },
                    { id: 'issues', label: `Issues (${rawIssues.length})`, icon: AlertCircle },
                    { id: 'commits', label: `Commits (${rawCommits.length})`, icon: GitCommit },
                  ].map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setActiveTab(t.id as any)}
                        className={`px-2.5 py-1 rounded text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                          activeTab === t.id ? 'bg-[#22242D] text-zinc-100' : 'text-zinc-500 hover:text-zinc-200'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" /> {t.label}
                      </button>
                    );
                  })}
                </div>

                {activeTab !== 'commits' && (
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    <input
                      value={itemSearch}
                      aria-label="Filter issues or pull requests"
                      onChange={(e) => setItemSearch(e.target.value)}
                      placeholder="Filter # or title…"
                      className="bg-[#09090B] border border-[#22242D] rounded-md px-2.5 py-1 text-xs text-zinc-200 placeholder-zinc-600 flex-1 sm:flex-none sm:w-40 focus:outline-none focus:border-blue-500"
                    />
                    <div className="flex gap-0.5 bg-[#0E0F13] p-0.5 rounded-md border border-[#22242D]">
                      {(['all', 'open', 'closed'] as const).map((st) => (
                        <button
                          key={st}
                          onClick={() => setStateFilter(st)}
                          className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize ${
                            stateFilter === st ? 'bg-[#22242D] text-zinc-100' : 'text-zinc-500 hover:text-zinc-200'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Items List */}
              <div className="divide-y divide-[#22242D] border border-[#22242D] rounded-md bg-[#0E0F13] max-h-[440px] overflow-y-auto">
                {activeTab === 'pulls' &&
                  (loadingPulls && selectedRepo ? (
                    <p className="p-4 text-xs text-zinc-500">Fetching pull requests…</p>
                  ) : filteredPulls.length === 0 ? (
                    <p className="p-4 text-xs text-zinc-500">No matching pull requests found.</p>
                  ) : (
                    filteredPulls.map((pr: any) => {
                      const prHref = safeExternalUrl(pr.url);
                      const statusStyle = pr.merged
                        ? 'bg-purple-500/10 text-purple-300 border-purple-500/25'
                        : pr.state === 'open'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                        : 'bg-zinc-500/10 text-zinc-400 border-zinc-600/30';
                      return (
                        <div key={pr.id} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="min-w-0">
                            {prHref ? (
                              <a
                                href={prHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[13px] font-medium text-zinc-100 hover:text-blue-400 truncate block"
                              >
                                <span className="font-mono text-zinc-500 mr-1.5">#{pr.number}</span>
                                {pr.title}
                              </a>
                            ) : (
                              <span className="text-[13px] font-medium text-zinc-100 truncate block">
                                <span className="font-mono text-zinc-500 mr-1.5">#{pr.number}</span>
                                {pr.title}
                              </span>
                            )}
                            <p className="text-[11px] text-zinc-500 mt-0.5 tabular-nums">
                              by {pr.author} · {new Date(pr.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <span className={`px-2 py-0.5 text-[10px] font-medium rounded border capitalize shrink-0 ${statusStyle}`}>
                            {pr.merged ? 'Merged' : pr.state}
                          </span>
                        </div>
                      );
                    })
                  ))}

                {activeTab === 'issues' &&
                  (loadingIssues && selectedRepo ? (
                    <p className="p-4 text-xs text-zinc-500">Fetching issues…</p>
                  ) : filteredIssues.length === 0 ? (
                    <p className="p-4 text-xs text-zinc-500">No matching issues found.</p>
                  ) : (
                    filteredIssues.map((issue: any) => {
                      const issueHref = safeExternalUrl(issue.url);
                      const statusStyle =
                        issue.state === 'open'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                          : 'bg-zinc-500/10 text-zinc-400 border-zinc-600/30';
                      return (
                        <div key={issue.id} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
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
                            <p className="text-[11px] text-zinc-500 mt-0.5 tabular-nums">
                              Opened by {issue.author} · {new Date(issue.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`px-2 py-0.5 text-[10px] font-medium rounded border capitalize ${statusStyle}`}>
                              {issue.state}
                            </span>
                            {selectedRepo && (
                              <button
                                onClick={() => convertIssueMutation.mutate({ repoId: selectedRepo._id, issue })}
                                className="btn-press px-2.5 py-1 bg-[#191B22] hover:bg-[#22242D] border border-[#22242D] text-blue-400 text-xs font-medium rounded inline-flex items-center gap-1"
                              >
                                <PlusCircle className="w-3.5 h-3.5" /> Create task
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  ))}

                {activeTab === 'commits' &&
                  (loadingCommits && selectedRepo ? (
                    <p className="p-4 text-xs text-zinc-500">Fetching commits…</p>
                  ) : rawCommits.length === 0 ? (
                    <p className="p-4 text-xs text-zinc-500">No commits found.</p>
                  ) : (
                    rawCommits.map((c: any) => {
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
