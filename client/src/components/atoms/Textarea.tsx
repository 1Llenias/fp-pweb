import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { hasError = false, className, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      className={cn(
        'w-full rounded-xl border bg-[#F8FBFF] px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400',
        'transition-colors focus:bg-white focus:outline-none focus:ring-2',
        hasError
          ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-200'
          : 'border-slate-200 focus:border-[#1E7AE8] focus:ring-sky-200',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
});
