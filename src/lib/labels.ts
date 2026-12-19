export const PRESET_LABELS = ['bug', 'feature', 'ui', 'api', 'docs', 'perf', 'security'] as const;

const LABEL_STYLES: Record<string, string> = {
  bug: 'bg-[#b4232c]/10 text-[#b4232c] border-[#b4232c]/20 dark:bg-[#e87178]/12 dark:text-[#f29aa0] dark:border-[#e87178]/25',
  feature: 'bg-[#0b6e69]/10 text-[#0b6e69] border-[#0b6e69]/22 dark:bg-[#36b5ad]/12 dark:text-[#5ed1ca] dark:border-[#36b5ad]/28',
  security: 'bg-[#9a5b0a]/10 text-[#9a5b0a] border-[#9a5b0a]/22 dark:bg-[#e0a04a]/12 dark:text-[#ecb76e] dark:border-[#e0a04a]/28',
  perf: 'bg-[#15623a]/10 text-[#15623a] border-[#15623a]/22 dark:bg-[#5bbd8a]/12 dark:text-[#7ed3a6] dark:border-[#5bbd8a]/28',
  testing: 'bg-[#1d4ed8]/8 text-[#1d4ed8] border-[#1d4ed8]/20 dark:bg-[#60a5fa]/12 dark:text-[#93c5fd] dark:border-[#60a5fa]/25',
};

const NEUTRAL_STYLE =
  'bg-[var(--bg-inset)] text-[var(--ink-secondary)] border-[var(--border-subtle)]';

export function getLabelStyle(label: string): string {
  const key = label.trim().toLowerCase();
  return LABEL_STYLES[key] || NEUTRAL_STYLE;
}
