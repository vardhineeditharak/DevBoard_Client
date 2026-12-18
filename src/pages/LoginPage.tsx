import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { DevBoardLogo } from '../components/DevBoardLogo';
import DotGrid from '../components/DotGrid';
import { getSafeErrorMessage } from '../lib/errors';

export function LoginPage() {
  const { login, demoLogin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const demoEnabled = import.meta.env.VITE_ENABLE_DEMO !== 'false';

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
    <div className="relative min-h-screen bg-[#09090B] flex items-center justify-center p-4 overflow-hidden">
      <div className="absolute inset-0" aria-hidden="true">
        <DotGrid
          baseColor="#272A35"
          activeColor="#3B82F6"
          shape="circle"
          dotSize={4}
          gap={20}
          proximity={140}
          strength={1}
          bounce={0.6}
          tension={0.4}
          returnDuration={0.8}
          shockRadius={320}
          shockStrength={5}
          swell={0.8}
          stretch={0.5}
          glow={0.5}
          fade={0.35}
          opacity={0.85}
          intro={true}
        />
      </div>

      <div className="relative z-10 w-full max-w-sm bg-[#13141A]/95 backdrop-blur-sm border border-[#22242D] rounded-lg p-6">
        <div className="mb-6">
          <DevBoardLogo size="md" />
        </div>

        <h1 className="text-lg font-semibold text-zinc-100">Sign in to DevBoard</h1>
        <p className="text-xs text-zinc-400 mt-1">Enter your workspace credentials to continue.</p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-zinc-300 mb-1">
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
              className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-medium text-zinc-300 mb-1">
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
              placeholder="••••••••"
              className="w-full bg-[#09090B] border border-[#22242D] rounded-md px-3 py-2 text-[13px] text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || demoLoading}
            className="btn-press w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-medium py-2 rounded-md text-[13px] flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Sign in
          </button>
        </form>

        {demoEnabled && (
          <button
            type="button"
            disabled={submitting || demoLoading}
            onClick={handleDemoLogin}
            className="btn-press mt-2.5 w-full bg-[#191B22] hover:bg-[#22242D] disabled:opacity-60 border border-[#22242D] text-zinc-300 font-medium py-2 rounded-md text-xs flex items-center justify-center gap-2"
          >
            {demoLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Try demo workspace
          </button>
        )}

        <p className="text-center text-xs text-zinc-500 mt-5">
          No account yet?{' '}
          <Link to="/register" className="text-blue-400 hover:text-blue-300 font-medium">
            Create account
          </Link>
        </p>
      </div>
    </div>
  );
}
