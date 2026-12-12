export function selectClassName(hasError = false): string {
  return [
    'h-10 w-full rounded-lg border bg-slate-900/90 px-3 text-sm text-slate-100',
    'transition-colors focus:outline-none focus:ring-2',
    hasError
      ? 'border-rose-500/70 focus:border-rose-400 focus:ring-rose-400/50'
      : 'border-slate-700/80 focus:border-indigo-400 focus:ring-indigo-400/50',
    'disabled:cursor-not-allowed disabled:opacity-50',
  ].join(' ');
}