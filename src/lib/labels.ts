export const PRESET_LABELS = ['bug', 'feature', 'ui', 'api', 'docs', 'perf', 'security'] as const;

const LABEL_STYLES: Record<string, string> = {
  bug: 'bg-rose-500/10 text-rose-300 border-rose-500/20',
  feature: 'bg-blue-500/10 text-blue-300 border-blue-500/20',
  ui: 'bg-violet-500/10 text-violet-300 border-violet-500/20',
  api: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/20',
  docs: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
  perf: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
  security: 'bg-orange-500/10 text-orange-300 border-orange-500/20',
};

const FALLBACK_STYLES = [
  'bg-zinc-500/10 text-zinc-300 border-zinc-600/30',
  'bg-sky-500/10 text-sky-300 border-sky-500/20',
  'bg-teal-500/10 text-teal-300 border-teal-500/20',
  'bg-indigo-500/10 text-indigo-300 border-indigo-500/20',
];

export function getLabelStyle(label: string): string {
  const key = label.trim().toLowerCase();
  if (LABEL_STYLES[key]) return LABEL_STYLES[key];
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) % FALLBACK_STYLES.length;
  }
  return FALLBACK_STYLES[hash];
}
