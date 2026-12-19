import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import { UserAvatar } from './UserAvatar';
import type { NotificationItem } from '../types';

interface NotificationResponse {
  items: NotificationItem[];
  unreadCount: number;
}

function safeInternalPath(link: string | undefined): string {
  if (!link || !link.startsWith('/') || link.startsWith('//') || link.includes('\\')) {
    return '/';
  }
  return link;
}

function formatRelativeTime(dateStr: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function NotificationBell() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const { data } = useQuery<NotificationResponse>({
    queryKey: ['notifications'],
    queryFn: async () => {
      const { data } = await api.get('/notifications', { params: { limit: 20 } });
      return data.data;
    },
    refetchInterval: 30000,
    refetchOnWindowFocus: true,
  });

  const items = data?.items || [];
  const unreadCount = data?.unreadCount || 0;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const markReadMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/notifications/${id}/read`),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] });
      const previous = queryClient.getQueryData<NotificationResponse>(['notifications']);
      if (previous) {
        let wasUnread = false;
        const nextItems = previous.items.map((n) => {
          if (n._id === id) {
            wasUnread = !n.read;
            return { ...n, read: true };
          }
          return n;
        });
        queryClient.setQueryData<NotificationResponse>(['notifications'], {
          items: nextItems,
          unreadCount: Math.max(0, previous.unreadCount - (wasUnread ? 1 : 0)),
        });
      }
      return { previous };
    },
    onError: (_, __, context) => {
      if (context?.previous) queryClient.setQueryData(['notifications'], context.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => api.patch('/notifications/read-all'),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] });
      const previous = queryClient.getQueryData<NotificationResponse>(['notifications']);
      if (previous) {
        queryClient.setQueryData<NotificationResponse>(['notifications'], {
          items: previous.items.map((n) => ({ ...n, read: true })),
          unreadCount: 0,
        });
      }
      return { previous };
    },
    onError: (_, __, context) => {
      if (context?.previous) queryClient.setQueryData(['notifications'], context.previous);
      toast.error('Could not mark notifications as read');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/notifications/${id}`),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['notifications'] });
      const previous = queryClient.getQueryData<NotificationResponse>(['notifications']);
      if (previous) {
        const target = previous.items.find((n) => n._id === id);
        queryClient.setQueryData<NotificationResponse>(['notifications'], {
          items: previous.items.filter((n) => n._id !== id),
          unreadCount: Math.max(0, previous.unreadCount - (target && !target.read ? 1 : 0)),
        });
      }
      return { previous };
    },
    onError: (_, __, context) => {
      if (context?.previous) queryClient.setQueryData(['notifications'], context.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const handleOpenItem = (item: NotificationItem) => {
    if (!item.read) markReadMutation.mutate(item._id);
    setOpen(false);
    navigate(safeInternalPath(item.link));
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
        aria-expanded={open}
        className="btn-secondary relative p-2 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
      >
        <Bell className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[var(--accent)] text-[10px] font-semibold text-white flex items-center justify-center tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="popover-surface fixed right-4 top-14 sm:absolute sm:right-0 sm:top-full sm:mt-2 w-[calc(100vw-2rem)] sm:w-96 rounded-lg overflow-hidden z-50"
        >
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-[13px] font-semibold text-[var(--ink-primary)]">Notifications</h2>
              {unreadCount > 0 && (
                <span className="text-[11px] font-medium text-[var(--accent)] tabular-nums">
                  {unreadCount} unread
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllMutation.mutate()}
                className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-[var(--border-subtle)]">
            {items.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Bell className="w-5 h-5 text-[var(--ink-muted)] mx-auto mb-2" aria-hidden="true" />
                <p className="text-[13px] text-[var(--ink-secondary)]">No notifications yet.</p>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item._id}
                  className={`group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-[var(--bg-hover)] ${
                    item.read ? 'opacity-70' : 'bg-[var(--accent-soft)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className="flex-1 flex items-start gap-2.5 text-left min-w-0"
                  >
                    <div className="relative shrink-0 mt-0.5">
                      <UserAvatar
                        user={
                          item.actorId
                            ? { name: item.actorId.name, avatar: item.actorId.avatar }
                            : null
                        }
                        size={26}
                      />
                      {!item.read && (
                        <span
                          className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[var(--accent)] ring-2 ring-[var(--bg-surface)]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] text-[var(--ink-primary)] leading-snug">
                        {item.message}
                      </p>
                      <p className="text-[11px] text-[var(--ink-muted)] mt-1 tabular-nums">
                        {formatRelativeTime(item.createdAt)}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(item._id)}
                    aria-label="Dismiss notification"
                    className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
