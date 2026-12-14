import { forwardRef, type SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { hasError = false, className, children, ...props },
  ref,
) {
  return (
    <select
      ref={ref}
      className={cn(
        'w-full appearance-none rounded-xl border bg-[#F8FBFF] px-3.5 py-2 text-sm text-slate-800',
        'transition-colors focus:bg-white focus:outline-none focus:ring-2',
        hasError
          ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-200'
          : 'border-slate-200 focus:border-[#1E7AE8] focus:ring-sky-200',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
});
