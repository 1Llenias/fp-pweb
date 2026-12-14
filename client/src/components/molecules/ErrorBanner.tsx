import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ErrorBannerProps {
  message: string;
  action?: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

export function ErrorBanner({ message, action, onDismiss, className }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700',
        className,
      )}
    >
      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rose-500" aria-hidden />
      <span className="flex-1 leading-relaxed">{message}</span>
      {action}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup"
          className="rounded px-1.5 text-rose-500 transition-colors hover:bg-rose-100 hover:text-rose-700"
        >
          ×
        </button>
      )}
    </div>
  );
}
