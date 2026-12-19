interface DevBoardLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

const sizes = {
  sm: 'w-6 h-6',
  md: 'w-7 h-7',
  lg: 'w-8 h-8',
};

export function DevBoardLogo({ size = 'md', showText = true, className = '' }: DevBoardLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className={`${sizes[size]} shrink-0`}
        aria-hidden="true"
      >
        <rect x="2" y="2" width="60" height="60" rx="13" fill="var(--ink-primary)" />
        <rect x="15" y="17" width="9.5" height="30" rx="2.5" fill="var(--ink-inverse)" />
        <rect x="28" y="17" width="9.5" height="20" rx="2.5" fill="var(--accent)" />
        <rect
          x="41"
          y="17"
          width="9.5"
          height="11.5"
          rx="2.5"
          fill="var(--ink-inverse)"
          fillOpacity="0.55"
        />
      </svg>
      {showText && (
        <span className="text-[15px] font-semibold tracking-[-0.025em] text-[var(--ink-primary)]">
          DevBoard
        </span>
      )}
    </div>
  );
}
