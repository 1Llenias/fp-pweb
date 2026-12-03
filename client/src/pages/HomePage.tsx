import { Badge, Button, Typography } from '@/components/atoms';
import { EmptyState } from '@/components/molecules';
import { Navbar } from '@/components/organisms';
import { MainLayout } from '@/components/templates';
import { useHealth } from '@/hooks/useHealth';

export function HomePage() {
  const { data: health, isLoading, isError, refetch } = useHealth();

  return (
    <MainLayout
      header={
        <Navbar health={health} isHealthLoading={isLoading} isHealthError={isError} />
      }
    >
      <div className="space-y-8">
        <section className="space-y-3">
          <Badge tone="neutral">ET234305 · Proyek Akhir Pemrograman Web</Badge>
          <Typography variant="h1">Arsitektur Dasar Siap Dikembangkan</Typography>
          <Typography variant="muted" className="max-w-2xl">
            Struktur monorepo menggunakan Atomic Design (React TSX + React Router + Tailwind CSS),
            Express.js, dan Prisma ORM dengan PostgreSQL (NeonDB). Tambahkan entitas dan alur
            bisnis setelah topik kelompok ditentukan.
          </Typography>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-2">
            <Typography variant="h3">Status Layanan</Typography>
            <Typography variant="muted">
              API: {isLoading ? 'Memeriksa...' : isError ? 'Offline' : 'Online'} · Database:{' '}
              {health ? health.database : 'Belum terhubung'}
            </Typography>
            <div className="pt-2">
              <Button variant="secondary" size="sm" onClick={() => void refetch()}>
                Perbarui Status
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-2">
            <Typography variant="h3">Checklist Ketentuan Minimum</Typography>
            <Typography variant="muted">
              Siapkan ≥4 tabel (induk–detail &amp; many-to-many), alur ≥4 status, aturan transaksi
              Prisma, endpoint CRUD + search/filter/sort/pagination, serta halaman daftar, detail,
              formulir, dan dashboard monitoring.
            </Typography>
          </div>
        </section>

        <EmptyState
          title="Belum ada modul bisnis aktif"
          description="Definisikan model di server/prisma/schema.prisma, buat API Express di server/src/, lalu tambahkan halaman daftar, detail (:id), formulir, dan dashboard di client/src/pages/."
        />
      </div>
    </MainLayout>
  );
}
