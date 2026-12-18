interface DevBoardLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

const sizes = {
  sm: 'w-7 h-7',
  md: 'w-8 h-8',
  lg: 'w-9 h-9',
};

export function DevBoardLogo({ size = 'md', showText = true, className = '' }: DevBoardLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className={`${sizes[size]} shrink-0 drop-shadow-[0_4px_12px_rgba(79,70,229,0.28)]`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="devboard-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1A2238" />
            <stop offset="100%" stopColor="#0E1320" />
          </linearGradient>
          <linearGradient id="devboard-left" x1="10" y1="18" x2="28" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
          <linearGradient id="devboard-right" x1="32" y1="16" x2="54" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#818CF8" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="14" fill="url(#devboard-bg)" stroke="#2B3759" strokeWidth="2.5" />
        <path
          d="M25 21L13 32L25 43"
          stroke="url(#devboard-left)"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M35.5 17.5L28.5 46.5"
          stroke="#A5B4FC"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M39 21L51 32L39 43"
          stroke="url(#devboard-right)"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showText && (
        <span className="text-lg font-semibold tracking-tight text-white">DevBoard</span>
      )}
    </div>
  );
}
