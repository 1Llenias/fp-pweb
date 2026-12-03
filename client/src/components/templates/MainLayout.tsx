import type { ReactNode } from 'react';
import { Typography } from '@/components/atoms';

export interface MainLayoutProps {
  header: ReactNode;
  children: ReactNode;
}

export function MainLayout({ header, children }: MainLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      {header}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">{children}</main>
      <footer className="border-t border-slate-800/80 py-5">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 sm:px-6">
          <Typography variant="caption">
            Atomic Design Architecture · React TSX + Express + Prisma + NeonDB
          </Typography>
        </div>
      </footer>
    </div>
  );
}
