import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import { authClient } from '../lib/authClient';

interface SocialProviders {
  google: boolean;
  github: boolean;
}

interface SocialAuthButtonsProps {
  disabled?: boolean;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}

export function SocialAuthButtons({ disabled = false }: SocialAuthButtonsProps) {
  const [loadingProvider, setLoadingProvider] = useState<'google' | 'github' | null>(null);

  const { data: providers } = useQuery<SocialProviders>({
    queryKey: ['auth-providers'],
    queryFn: async () => {
      const { data } = await api.get('/auth/providers');
      return data.data;
    },
    staleTime: 60_000,
  });

  const handleSocial = async (provider: 'google' | 'github') => {
    if (providers && !providers[provider]) {
      const envHint =
        provider === 'google'
          ? 'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET'
          : 'GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET';
      toast.error(`${provider === 'google' ? 'Google' : 'GitHub'} OAuth is not configured yet. Add ${envHint} to server/.env.`);
      return;
    }

    setLoadingProvider(provider);
    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL: `${window.location.origin}/`,
        errorCallbackURL: `${window.location.origin}/login?error=oauth`,
      });
      if (result?.error) {
        toast.error(
          `Could not start ${provider === 'google' ? 'Google' : 'GitHub'} sign-in. Check your OAuth env configuration.`
        );
        setLoadingProvider(null);
      }
    } catch {
      toast.error(
        `Could not start ${provider === 'google' ? 'Google' : 'GitHub'} sign-in. Check your OAuth env configuration.`
      );
      setLoadingProvider(null);
    }
  };

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        disabled={disabled || loadingProvider !== null}
        onClick={() => handleSocial('google')}
        className="btn-secondary w-full py-2.5 px-3.5 text-[13px] flex items-center justify-center gap-2.5"
      >
        {loadingProvider === 'google' ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleIcon />}
        Continue with Google
      </button>

      <button
        type="button"
        disabled={disabled || loadingProvider !== null}
        onClick={() => handleSocial('github')}
        className="btn-secondary w-full py-2.5 px-3.5 text-[13px] flex items-center justify-center gap-2.5"
      >
        {loadingProvider === 'github' ? <Loader2 className="w-4 h-4 animate-spin" /> : <GitHubIcon />}
        Continue with GitHub
      </button>
    </div>
  );
}
