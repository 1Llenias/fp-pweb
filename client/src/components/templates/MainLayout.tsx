import type { ReactNode } from 'react';

export interface MainLayoutProps {
  header: ReactNode;
  children: ReactNode;
}

export function MainLayout({ header, children }: MainLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F2F7FD] text-slate-800">
      {header}
      <main className="mx-auto w-full max-w-[1380px] flex-1 px-6 py-8 lg:px-10">{children}</main>
      <footer className="mt-auto bg-gradient-to-r from-[#0F5BD8] via-[#1C77E6] to-[#3B9BF8] py-5 text-white">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-2 px-6 text-xs text-sky-100 lg:px-10">
          <span>ET234305 Pemrograman Web · Sistem Peminjaman Alat Laboratorium IoT ITS</span>
          <span>Atomic Design TSX · Express · Prisma · NeonDB</span>
        </div>
      </footer>
    </div>
  );
}
