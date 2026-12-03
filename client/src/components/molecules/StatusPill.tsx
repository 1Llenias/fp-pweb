import { Badge } from '@/components/atoms';
import { cn } from '@/lib/cn';
import type { StatusTone } from '@/types/common.types';

export interface StatusPillProps {
  label: string;
  tone: StatusTone;
}

const dotClasses: Record<StatusTone, string> = {
  neutral: 'bg-slate-400',
  success: 'bg-emerald-400',
  warning: 'bg-amber-400',
  danger: 'bg-rose-400',
};

export function StatusPill({ label, tone }: StatusPillProps) {
  return (
    <Badge tone={tone}>
      <span className={cn('h-1.5 w-1.5 rounded-full', dotClasses[tone])} />
      {label}
    </Badge>
  );
}
