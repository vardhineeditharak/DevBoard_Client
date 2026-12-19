import { createAuthClient } from 'better-auth/client';
import { dashClient, sentinelClient } from '@better-auth/infra/client';

function resolveServerOrigin(): string {
  const configured = import.meta.env.VITE_API_URL?.trim();

  if (import.meta.env.PROD) {
    if (!configured) {
      throw new Error('VITE_API_URL must be configured in production builds');
    }
    const parsed = new URL(configured);
    if (parsed.protocol !== 'https:') {
      throw new Error('VITE_API_URL must use HTTPS in production');
    }
    return parsed.origin;
  }

  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      return 'http://localhost:5000';
    }
  }

  return 'http://localhost:5000';
}

export const authClient = createAuthClient({
  baseURL: resolveServerOrigin(),
  basePath: '/api/auth',
  plugins: [
    dashClient(),
    sentinelClient({
      autoSolveChallenge: true,
    }),
  ],
});
