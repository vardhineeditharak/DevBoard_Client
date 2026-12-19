import { Blobatar } from '@blobatar/react';
import 'blobatar/motion.css';

interface AvatarUser {
  name?: string;
  email?: string;
  avatar?: string;
}

interface UserAvatarProps {
  user?: AvatarUser | null;
  seed?: string;
  size?: number;
  animate?: boolean;
  className?: string;
}

export function UserAvatar({
  user,
  seed,
  size = 28,
  animate = false,
  className = '',
}: UserAvatarProps) {
  const resolvedSeed = seed || user?.avatar || user?.email || user?.name || 'devboard-user';
  const label = user?.name || 'User';

  if (animate) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-full overflow-hidden ring-1 ring-[var(--border-subtle)] shrink-0 ${className}`}
        style={{ width: size, height: size }}
        title={label}
      >
        <Blobatar name={resolvedSeed} size={size} animate="hover" title={label} />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full overflow-hidden ring-1 ring-[var(--border-subtle)] shrink-0 ${className}`}
      style={{ width: size, height: size }}
      title={label}
    >
      <Blobatar name={resolvedSeed} size={size} alt={label} title={label} />
    </span>
  );
}
