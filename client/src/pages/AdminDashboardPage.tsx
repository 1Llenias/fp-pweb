import { Badge, Typography } from '@/components/atoms';
import { EmptyState } from '@/components/molecules';
import { Navbar } from '@/components/organisms';
import { MainLayout } from '@/components/templates';
import { useAuth } from '@/context/AuthContext';
import { useHealth } from '@/hooks/useHealth';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const { data: health, isLoading, isError } = useHealth();

  return (
    <MainLayout
      header={
        <Navbar health={health} isHealthLoading={isLoading} isHealthError={isError} />
      }
    >
      <div className="space-y-6">
        <section className="space-y-3">
          <Badge tone="warning">Area Admin</Badge>
          <Typography variant="h1">Dashboard Admin</Typography>
          <Typography variant="muted">
            Halaman ini hanya bisa diakses oleh pengguna dengan role ADMIN. Masuk sebagai{' '}
            {user?.name ?? 'admin'}.
          </Typography>
        </section>

        <EmptyState
          title="Dashboard belum diisi"
          description="Tambahkan ringkasan status dan kategori di sini, lalu daftarkan rute admin lain di dalam grup <AdminRoute /> pada client/src/App.tsx."
        />
      </div>
    </MainLayout>
  );
}
