import type { ReactNode } from 'react';
import { Typography } from '@/components/atoms';

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-10 text-center">
      <Typography variant="h3">{title}</Typography>
      <Typography variant="muted" className="mt-1.5 max-w-md">
        {description}
      </Typography>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
