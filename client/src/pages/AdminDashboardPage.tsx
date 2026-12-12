import { useCallback, useEffect, useState } from 'react';
import type { DashboardRingkasan } from '@fp-pweb/shared';
import {
  STATUS_PEMINJAMAN_LABEL,
  STATUS_UNIT_LABEL,
  StatusPeminjaman,
  StatusUnit,
} from '@fp-pweb/shared';
import { Badge, Button, Typography } from '@/components/atoms';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/molecules';
import { AppShell } from '@/components/templates/AppShell';
import { useAuth } from '@/context/AuthContext';
import { getErrorMessage } from '@/lib/formErrors';
import { dashboardService } from '@/services/dashboard.service';

const POLL_INTERVAL_MS = 15_000;

function formatWaktu(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('id-ID', { hour12: false });
  } catch {
    return iso;
  }
}

function StatusCard({ label, nilai, tone }: { label: string; nilai: number; tone: 'success' | 'warning' | 'danger' | 'neutral' }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <Badge tone={tone}>{label}</Badge>
      <Typography variant="h2" className="mt-2">
        {nilai}
      </Typography>
    </div>
  );
}

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardRingkasan | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: 'initial' | 'refresh') => {
    if (mode === 'refresh') setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);
    try {
      setData(await dashboardService.ringkasan());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      if (mode === 'refresh') setIsRefreshing(false);
      else setIsLoading(false);
    }
  }, []);

  // Muat pertama kali, lalu auto-refresh berkala (useEffect + setInterval).
  useEffect(() => {
    void load('initial');
    const timer = window.setInterval(() => void load('refresh'), POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <Badge tone="warning">Area Admin</Badge>
            <Typography variant="h1">Dashboard Monitoring</Typography>
            <Typography variant="muted">
              Ringkasan seluruh data lab. Halo, {user?.name ?? 'Admin'} — data diperbarui otomatis
              tiap {POLL_INTERVAL_MS / 1000} detik.
            </Typography>
          </div>
          <div className="flex items-center gap-3">
            {data && (
              <Typography variant="caption" className={isRefreshing ? 'opacity-60' : ''}>
                Diperbarui {formatWaktu(data.generatedAt)}
              </Typography>
            )}
            <Button
              variant="secondary"
              size="sm"
              isLoading={isRefreshing}
              onClick={() => void load('refresh')}
            >
              Muat ulang
            </Button>
          </div>
        </div>

        {error && (
          <ErrorBanner
            message={error}
            action={
              <Button variant="secondary" size="sm" onClick={() => void load('refresh')}>
                Coba lagi
              </Button>
            }
          />
        )}

        {isLoading && !data ? (
          <LoadingState label="Memuat ringkasan dashboard..." />
        ) : !data ? (
          <EmptyState
            title="Belum ada data"
            description="Ringkasan akan muncul setelah ada data peminjaman, alat, dan kategori."
          />
        ) : (
          <div className={`space-y-8 transition-opacity ${isRefreshing ? 'opacity-60' : ''}`}>
            <section className="grid gap-4 sm:grid-cols-3">
              <StatusCard label="Total Peminjaman" nilai={data.totalPeminjaman} tone="neutral" />
              <StatusCard label="Total Alat" nilai={data.totalAlat} tone="neutral" />
              <StatusCard label="Total Kategori" nilai={data.totalKategori} tone="neutral" />
            </section>

            <section className="space-y-3">
              <Typography variant="h3">Peminjaman per Status</Typography>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatusCard
                  label={STATUS_PEMINJAMAN_LABEL.DIAJUKAN}
                  nilai={data.peminjamanPerStatus[StatusPeminjaman.DIAJUKAN]}
                  tone="warning"
                />
                <StatusCard
                  label={STATUS_PEMINJAMAN_LABEL.DISETUJUI}
                  nilai={data.peminjamanPerStatus[StatusPeminjaman.DISETUJUI]}
                  tone="success"
                />
                <StatusCard
                  label={STATUS_PEMINJAMAN_LABEL.DITOLAK}
                  nilai={data.peminjamanPerStatus[StatusPeminjaman.DITOLAK]}
                  tone="danger"
                />
                <StatusCard
                  label={STATUS_PEMINJAMAN_LABEL.DIKEMBALIKAN}
                  nilai={data.peminjamanPerStatus[StatusPeminjaman.DIKEMBALIKAN]}
                  tone="neutral"
                />
              </div>
            </section>

            <section className="space-y-3">
              <Typography variant="h3">Status Unit Alat</Typography>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatusCard
                  label={STATUS_UNIT_LABEL.READY}
                  nilai={data.unitPerStatus[StatusUnit.READY]}
                  tone="success"
                />
                <StatusCard
                  label={STATUS_UNIT_LABEL.DIPINJAM}
                  nilai={data.unitPerStatus[StatusUnit.DIPINJAM]}
                  tone="warning"
                />
                <StatusCard
                  label={STATUS_UNIT_LABEL.MAINTENANCE}
                  nilai={data.unitPerStatus[StatusUnit.MAINTENANCE]}
                  tone="neutral"
                />
                <StatusCard
                  label={STATUS_UNIT_LABEL.RUSAK}
                  nilai={data.unitPerStatus[StatusUnit.RUSAK]}
                  tone="danger"
                />
              </div>
            </section>

            <section className="space-y-3">
              <Typography variant="h3">Alat per Kategori</Typography>
              {data.alatPerKategori.length === 0 ? (
                <EmptyState title="Belum ada kategori" description="Tambahkan kategori dan alat." />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-900/80 text-xs uppercase tracking-wide text-slate-400">
                      <tr>
                        <th className="px-4 py-3 font-medium">Kategori</th>
                        <th className="px-4 py-3 text-right font-medium">Jumlah Alat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {data.alatPerKategori.map((row) => (
                        <tr key={row.kategoriId} className="bg-slate-900/40">
                          <td className="px-4 py-3 font-medium text-slate-100">{row.nama}</td>
                          <td className="px-4 py-3 text-right text-slate-300">{row.jumlahAlat}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
