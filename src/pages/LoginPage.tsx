import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, Moon, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { DevBoardLogo } from '../components/DevBoardLogo';
import { SocialAuthButtons } from '../components/SocialAuthButtons';
import DotGrid from '../components/DotGrid';
import { getSafeErrorMessage } from '../lib/errors';

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  state_mismatch: 'Sign-in session expired or cookies were blocked. Please try again.',
  access_denied: 'Sign-in was canceled or access was denied by the provider.',
  email_not_found: 'Your OAuth account did not provide a verified email address.',
  account_not_linked: 'An account with this email already exists. Sign in with your email and password.',
  invalid_callback_url: 'Callback URL is not trusted. Check CLIENT_URL and BETTER_AUTH_URL on the server.',
  unable_to_create_user: 'Could not create your account from the OAuth profile.',
  oauth_code_verification_failed: 'Could not verify the OAuth authorization code. Check client secret and redirect URI.',
};

export function LoginPage() {
  const { login, demoLogin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const demoEnabled = import.meta.env.VITE_ENABLE_DEMO !== 'false';
  const isDark = theme === 'dark';

  useEffect(() => {
    const oauthError = searchParams.get('error');
    if (oauthError) {
      const safeCode = oauthError.trim().toLowerCase();
      const message = Object.prototype.hasOwnProperty.call(OAUTH_ERROR_MESSAGES, safeCode)
        ? OAUTH_ERROR_MESSAGES[safeCode]
        : `Social sign-in failed (${safeCode.replace(/[^a-z0-9_-]/g, '') || 'oauth'}). Please try again.`;
      toast.error(message);
      const next = new URLSearchParams(searchParams);
      next.delete('error');
      next.delete('error_description');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
      toast.success('Signed in');
      navigate('/');
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setDemoLoading(true);
    try {
      await demoLogin();
      toast.success('Signed in to demo workspace');
      navigate('/');
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Demo login unavailable'));
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[var(--bg-canvas)] overflow-hidden flex flex-col">
      <div className="absolute inset-0" aria-hidden="true">
        <DotGrid
          baseColor={isDark ? '#2B313B' : '#CFD5DF'}
          activeColor={isDark ? '#36B5AD' : '#0B6E69'}
          shape="circle"
          dotSize={3.5}
          gap={22}
          proximity={150}
          strength={0.9}
          bounce={0.5}
          tension={0.35}
          returnDuration={0.85}
          shockRadius={300}
          shockStrength={4.5}
          swell={0.7}
          stretch={0.45}
          glow={0.35}
          fade={0.3}
          opacity={isDark ? 0.85 : 0.78}
          intro={true}
        />
      </div>

      {/* Minimal Top Bar */}
      <header className="relative z-10 px-6 lg:px-12 py-6 flex items-center justify-between">
        <DevBoardLogo size="md" />
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="btn-secondary p-2 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* Asymmetric Split Editorial Stage */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 lg:px-12 pb-16 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-7 space-y-5">
            <h1 className="text-[36px] sm:text-[48px] font-semibold tracking-[-0.035em] leading-[1.06] text-[var(--ink-primary)] max-w-xl">
              Engineering boards grounded in your repositories.
            </h1>
            <p className="text-[15.5px] text-[var(--ink-secondary)] leading-relaxed max-w-md">
              Connect public GitHub repos, pull issues and pull requests straight onto workspace
              boards, and track team throughput without extra sprawl.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-[var(--bg-surface)]/95 backdrop-blur-sm border border-[var(--border-subtle)] rounded-lg shadow-[var(--shadow-pop)] p-7 sm:p-8">
              <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--ink-primary)]">
                Sign in
              </h2>
              <p className="text-[13px] text-[var(--ink-muted)] mt-1">
                Enter your workspace credentials to continue.
              </p>

              <div className="mt-5">
                <SocialAuthButtons disabled={submitting || demoLoading} />
              </div>

              <div className="my-5 flex items-center gap-3">
                <div className="flex-1 h-px bg-[var(--border-subtle)]" />
                <span className="text-[11px] text-[var(--ink-muted)]">or continue with email</span>
                <div className="flex-1 h-px bg-[var(--border-subtle)]" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                  >
                    Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    spellCheck={false}
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="input-field w-full px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                  >
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    name="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="input-field w-full px-3.5 py-2.5 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || demoLoading}
                  className="btn-primary w-full py-2.5 text-sm flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Sign in
                </button>
              </form>

              {demoEnabled && (
                <button
                  type="button"
                  disabled={submitting || demoLoading}
                  onClick={handleDemoLogin}
                  className="btn-secondary mt-3 w-full py-2.5 text-[13px] flex items-center justify-center gap-2"
                >
                  {demoLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  Try demo workspace
                </button>
              )}

              <p className="text-center text-xs text-[var(--ink-muted)] mt-6">
                No account yet?{' '}
                <Link
                  to="/register"
                  className="text-[var(--accent)] hover:underline font-medium"
                >
                  Create account
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
