import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Dices,
  GitBranch,
  Loader2,
  Moon,
  Sun,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import { getSafeErrorMessage } from '../lib/errors';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { useTheme } from '../context/ThemeContext';
import { DevBoardLogo } from '../components/DevBoardLogo';
import { UserAvatar } from '../components/UserAvatar';

type StarterTemplate = 'blank' | 'web-app' | 'api-service' | 'design-system';

const ROLE_OPTIONS = [
  'Full-Stack Developer',
  'Frontend Engineer',
  'Backend Engineer',
  'Staff Engineer',
  'DevOps / SRE',
  'QA Engineer',
  'Product Designer',
  'Engineering Manager',
];

const TEMPLATES: Array<{ id: StarterTemplate; title: string; summary: string }> = [
  { id: 'blank', title: 'Blank workspace', summary: 'Start empty and organize your own projects.' },
  { id: 'web-app', title: 'Web application', summary: 'Includes navigation, error boundary, and CSP tasks.' },
  { id: 'api-service', title: 'API service', summary: 'Includes validation, health check, and test tasks.' },
  { id: 'design-system', title: 'Design system', summary: 'Includes tokens, spacing rules, and audit tasks.' },
];

const QUICK_REPOS = ['vercel/next.js', 'vitejs/vite', 'facebook/react'];

function randomSeed() {
  return `dev-${Math.random().toString(36).slice(2, 10)}`;
}

export function OnboardingPage() {
  const { user, refreshUser } = useAuth();
  const { setActiveWorkspaceId } = useWorkspace();
  const { theme, toggleTheme } = useTheme();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState(user?.name || '');
  const [roleTitle, setRoleTitle] = useState(user?.roleTitle || 'Full-Stack Developer');
  const [avatarSeed, setAvatarSeed] = useState(user?.avatar || user?.email || 'devboard-user');

  const firstName = (name || user?.name || 'Developer').trim().split(' ')[0];
  const [workspaceName, setWorkspaceName] = useState(`${firstName}'s Workspace`);
  const [workspaceDescription, setWorkspaceDescription] = useState('');
  const [template, setTemplate] = useState<StarterTemplate>('web-app');

  const [repoUrl, setRepoUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isDark = theme === 'dark';

  const handleSkip = async () => {
    setSubmitting(true);
    try {
      await api.post('/auth/onboarding', { skip: true });
      await refreshUser();
      navigate('/');
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Could not skip setup right now'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinish = async () => {
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/onboarding', {
        name: name.trim() || undefined,
        roleTitle: roleTitle.trim() || undefined,
        avatar: avatarSeed,
        workspaceName: workspaceName.trim() || undefined,
        workspaceDescription: workspaceDescription.trim() || undefined,
        template,
        repoUrl: repoUrl.trim() || undefined,
      });

      await refreshUser();
      if (data.workspace?._id) {
        setActiveWorkspaceId(data.workspace._id);
      }
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      queryClient.invalidateQueries({ queryKey: ['github-repos'] });

      if (data.githubWarning) {
        toast.warning(data.githubWarning);
      } else {
        toast.success('Workspace ready');
      }

      if (data.project?._id) {
        navigate(`/projects/${data.project._id}`);
      } else {
        navigate('/');
      }
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Could not complete onboarding'));
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { id: 1 as const, label: 'Profile' },
    { id: 2 as const, label: 'Workspace' },
    { id: 3 as const, label: 'Repository' },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] flex flex-col">
      {/* Minimal Top Bar */}
      <header className="px-6 lg:px-12 py-5 border-b border-[var(--border-subtle)] bg-[var(--bg-shell)]/60 flex items-center justify-between gap-4">
        <DevBoardLogo size="md" />

        <div className="hidden sm:flex items-center gap-6">
          {steps.map((item) => {
            const done = step > item.id;
            const active = step === item.id;
            return (
              <div key={item.id} className="flex items-center gap-2 text-xs font-medium">
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center tabular-nums border ${
                    done
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                      : active
                      ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--ink-inverse)]'
                      : 'border-[var(--border-strong)] text-[var(--ink-muted)]'
                  }`}
                >
                  {done ? <Check className="w-3 h-3" /> : item.id}
                </span>
                <span
                  className={
                    active || done ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
                  }
                >
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="btn-secondary p-2 text-[var(--ink-secondary)]"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleSkip}
            className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] px-2.5 py-1.5"
          >
            Skip setup
          </button>
        </div>
      </header>

      {/* Wizard Stage */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-xl sheet shadow-[var(--shadow-pop)] overflow-hidden">
          <div className="h-1 bg-[var(--bg-shell)]">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-200"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>

          <div className="p-7 sm:p-8">
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
                    Set up your profile
                  </h1>
                  <p className="text-[13.5px] text-[var(--ink-muted)] mt-1">
                    How teammates will see you on tasks, boards, and comments.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-[var(--bg-inset)] border border-[var(--border-subtle)] rounded-lg">
                  <div className="flex items-center gap-4">
                    <UserAvatar user={user} seed={avatarSeed} size={56} animate />
                    <div>
                      <p className="text-sm font-semibold text-[var(--ink-primary)]">
                        {name || user?.name || 'Developer'}
                      </p>
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5">{roleTitle}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAvatarSeed(randomSeed())}
                    className="btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
                  >
                    <Dices className="w-3.5 h-3.5 text-[var(--accent)]" />
                    Randomize avatar
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="onb-name"
                      className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                    >
                      Full name
                    </label>
                    <input
                      id="onb-name"
                      required
                      minLength={2}
                      maxLength={80}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="input-field w-full px-3 py-2 text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="onb-role"
                      className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                    >
                      Role title
                    </label>
                    <select
                      id="onb-role"
                      value={roleTitle}
                      onChange={(e) => setRoleTitle(e.target.value)}
                      className="input-field w-full px-3 py-2 text-[13.5px]"
                    >
                      {ROLE_OPTIONS.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
                    Configure your workspace
                  </h1>
                  <p className="text-[13.5px] text-[var(--ink-muted)] mt-1">
                    Name your team space and optionally seed a starter project board.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="onb-ws-name"
                      className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                    >
                      Workspace name
                    </label>
                    <input
                      id="onb-ws-name"
                      required
                      minLength={2}
                      maxLength={80}
                      value={workspaceName}
                      onChange={(e) => setWorkspaceName(e.target.value)}
                      placeholder="Core Engineering"
                      className="input-field w-full px-3 py-2 text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="onb-ws-desc"
                      className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                    >
                      Description <span className="text-[var(--ink-muted)] font-normal">(optional)</span>
                    </label>
                    <input
                      id="onb-ws-desc"
                      maxLength={300}
                      value={workspaceDescription}
                      onChange={(e) => setWorkspaceDescription(e.target.value)}
                      placeholder="Main product engineering and delivery board"
                      className="input-field w-full px-3 py-2 text-[13.5px]"
                    />
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-[var(--ink-secondary)] mb-2">
                    Starter project blueprint
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {TEMPLATES.map((item) => {
                      const active = template === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setTemplate(item.id)}
                          className={`p-3.5 rounded-md border text-left transition-colors ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <p className="text-[13px] font-semibold text-[var(--ink-primary)]">
                            {item.title}
                          </p>
                          <p className="text-xs text-[var(--ink-muted)] mt-1 leading-snug">
                            {item.summary}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-[var(--ink-primary)]">
                    Connect a repository
                  </h1>
                  <p className="text-[13.5px] text-[var(--ink-muted)] mt-1">
                    Optionally mirror a public GitHub repository to pull in issues, PRs, and commits.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="onb-repo"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                  >
                    Public GitHub URL or owner/repo{' '}
                    <span className="text-[var(--ink-muted)] font-normal">(optional)</span>
                  </label>
                  <div className="relative">
                    <GitBranch className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="onb-repo"
                      value={repoUrl}
                      onChange={(e) => setRepoUrl(e.target.value)}
                      placeholder="https://github.com/vercel/next.js"
                      className="input-field w-full pl-9 pr-3.5 py-2.5 text-[13.5px] font-mono"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-[var(--ink-muted)]">Quick fill:</span>
                  {QUICK_REPOS.map((slug) => (
                    <button
                      key={slug}
                      type="button"
                      onClick={() => setRepoUrl(`https://github.com/${slug}`)}
                      className="px-2.5 py-1 text-xs font-mono bg-[var(--bg-inset)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] rounded text-[var(--ink-secondary)]"
                    >
                      {slug}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Navigation Footer */}
            <div className="mt-8 pt-5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
              {step > 1 ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
                  className="btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
              ) : (
                <span className="text-xs text-[var(--ink-muted)]">Step {step} of 3</span>
              )}

              {step < 3 ? (
                <button
                  type="button"
                  disabled={
                    (step === 1 && name.trim().length < 2) ||
                    (step === 2 && workspaceName.trim().length < 2)
                  }
                  onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
                  className="btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
                >
                  Continue
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleFinish}
                  className="btn-primary px-4 py-2 text-xs inline-flex items-center gap-2"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {repoUrl.trim() ? 'Import and launch' : 'Launch workspace'}
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
