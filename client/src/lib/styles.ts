export function selectClassName(hasError = false): string {
  return [
    'h-10 w-full rounded-xl border bg-[#F8FBFF] px-3.5 text-sm text-slate-800',
    'transition-colors focus:bg-white focus:outline-none focus:ring-2',
    hasError
      ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-200'
      : 'border-slate-200 focus:border-[#1E7AE8] focus:ring-sky-200',
    'disabled:cursor-not-allowed disabled:opacity-50',
  ].join(' ');
}
