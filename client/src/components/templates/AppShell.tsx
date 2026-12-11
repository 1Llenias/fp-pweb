import type { ReactNode } from 'react';
import { Navbar } from '@/components/organisms';
import { useHealth } from '@/hooks/useHealth';
import { MainLayout } from './MainLayout';

// Kerangka halaman setelah login: Navbar (dengan status API) + MainLayout.
export function AppShell({ children }: { children: ReactNode }) {
  const { data, isLoading, isError } = useHealth();

  return (
    <MainLayout header={<Navbar health={data} isHealthLoading={isLoading} isHealthError={isError} />}>
      {children}
    </MainLayout>
  );
}