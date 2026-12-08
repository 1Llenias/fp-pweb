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
        'flex items-start gap-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-300',
        className,
      )}
    >
      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" aria-hidden />
      <span className="flex-1 leading-relaxed">{message}</span>
      {action}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup"
          className="rounded px-1 text-rose-300/70 transition-colors hover:text-rose-200"
        >
          ×
        </button>
      )}
    </div>
  );
}
