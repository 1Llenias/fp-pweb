import { Spinner, Typography } from '@/components/atoms';
import { cn } from '@/lib/cn';

export interface LoadingStateProps {
  label?: string;
  className?: string;
}

export function LoadingState({ label = 'Memuat data...', className }: LoadingStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-12 text-[#1462D8]', className)}>
      <Spinner size="lg" />
      <Typography variant="muted">{label}</Typography>
    </div>
  );
}
