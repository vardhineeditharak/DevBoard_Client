export function getSafeErrorMessage(err: unknown, fallback: string): string {
  const anyErr = err as { response?: { status?: number; data?: { message?: string } } };
  const status = anyErr?.response?.status;

  if (status === 401) return 'Authentication required. Please sign in again.';
  if (status === 403) return 'You do not have permission to perform this action.';
  if (status === 404) return 'The requested resource was not found.';
  if (status === 409) return anyErr?.response?.data?.message || 'This item already exists.';
  if (status === 429) return 'Too many requests. Please wait a moment and try again.';
  if (status && status >= 500) return 'Server error. Please try again shortly.';

  if (status === 400 && anyErr?.response?.data?.message) {
    return anyErr.response.data.message;
  }

  return fallback;
}
