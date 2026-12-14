import type { ReactNode } from 'react';
import { Typography } from '@/components/atoms';

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-sky-200 bg-white px-6 py-10 text-center shadow-[0_10px_28px_-14px_rgba(20,98,216,0.14)]">
      <Typography variant="h3">{title}</Typography>
      <Typography variant="muted" className="mt-1.5 max-w-md">
        {description}
      </Typography>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
