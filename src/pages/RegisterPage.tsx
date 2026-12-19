import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { DevBoardLogo } from '../components/DevBoardLogo';
import { SocialAuthButtons } from '../components/SocialAuthButtons';
import { getSafeErrorMessage } from '../lib/errors';

const ROLE_PRESETS = [
  'Full-Stack Developer',
  'Frontend Engineer',
  'Backend Engineer',
  'Staff Engineer',
  'DevOps / SRE',
  'Product Manager',
];

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [roleTitle, setRoleTitle] = useState('Full-Stack Developer');
  const [workspaceName, setWorkspaceName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const passwordChecks = useMemo(() => {
    return {
      length: password.length >= 8,
      number: /\d/.test(password),
      upper: /[A-Z]/.test(password),
      match: password.length > 0 && password === confirmPassword,
    };
  }, [password, confirmPassword]);

  const strengthScore =
    Number(passwordChecks.length) + Number(passwordChecks.number) + Number(passwordChecks.upper);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setSubmitting(true);
    try {
      await register(name, email, password, {
        roleTitle,
        workspaceName: workspaceName.trim() || undefined,
      });
      toast.success('Account created');
      navigate('/onboarding');
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] flex flex-col">
      <header className="px-6 lg:px-12 py-6">
        <Link to="/login">
          <DevBoardLogo size="md" />
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 pb-12">
        <div className="w-full max-w-md sheet p-7 sm:p-8 shadow-[var(--shadow-pop)]">
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-[var(--ink-primary)]">
            Create your account
          </h1>
          <p className="text-[13px] text-[var(--ink-muted)] mt-1">
            Set up your developer profile and starting workspace.
          </p>

          <div className="mt-5">
            <SocialAuthButtons disabled={submitting} />
          </div>

          <div className="my-5 flex items-center gap-3">
            <div className="flex-1 h-px bg-[var(--border-subtle)]" />
            <span className="text-[11px] text-[var(--ink-muted)]">or sign up with email</span>
            <div className="flex-1 h-px bg-[var(--border-subtle)]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                  Full name
                </label>
                <input
                  type="text"
                  name="name"
                  autoComplete="name"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jane Doe"
                  className="input-field w-full px-3 py-2 text-[13.5px]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                  Role title
                </label>
                <select
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  className="input-field w-full px-2.5 py-2 text-[13px]"
                >
                  {ROLE_PRESETS.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                Work email
              </label>
              <input
                type="email"
                name="email"
                autoComplete="email"
                spellCheck={false}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@company.com"
                className="input-field w-full px-3 py-2 text-[13.5px]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                Initial workspace name{' '}
                <span className="text-[var(--ink-muted)] font-normal">(optional)</span>
              </label>
              <input
                type="text"
                minLength={2}
                maxLength={80}
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                placeholder="Core Engineering"
                className="input-field w-full px-3 py-2 text-[13.5px]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="input-field w-full pl-3 pr-9 py-2 text-[13.5px]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {password.length > 0 && (
                <div className="mt-2 space-y-1.5">
                  <div className="flex gap-1 h-1">
                    {[1, 2, 3].map((step) => (
                      <div
                        key={step}
                        className={`flex-1 rounded-full transition-colors ${
                          strengthScore >= step
                            ? strengthScore === 3
                              ? 'bg-[var(--ok)]'
                              : strengthScore === 2
                              ? 'bg-[var(--warn)]'
                              : 'bg-[var(--danger)]'
                            : 'bg-[var(--bg-shell)]'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-3 text-[11px] text-[var(--ink-muted)]">
                    <span
                      className={`inline-flex items-center gap-1 ${
                        passwordChecks.length ? 'text-[var(--ok)]' : ''
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" /> 8+ chars
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        passwordChecks.upper ? 'text-[var(--ok)]' : ''
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" /> Uppercase
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        passwordChecks.number ? 'text-[var(--ok)]' : ''
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" /> Number
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                Confirm password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                name="confirmPassword"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="input-field w-full px-3 py-2 text-[13.5px]"
              />
              {confirmPassword.length > 0 && !passwordChecks.match && (
                <p className="text-[11px] text-[var(--danger)] mt-1">Passwords do not match</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || (confirmPassword.length > 0 && !passwordChecks.match)}
              className="btn-primary w-full py-2.5 text-sm flex items-center justify-center gap-2 mt-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Create account
            </button>
          </form>

          <p className="text-center text-xs text-[var(--ink-muted)] mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-[var(--accent)] hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
