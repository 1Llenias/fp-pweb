import { useCallback, useEffect, useState } from 'react';
import type { OverdueItem, ReminderHasil } from '@fp-pweb/shared';
import { Badge, Button, Typography } from '@/components/atoms';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/molecules';
import { AppShell } from '@/components/templates/AppShell';
import { getErrorMessage } from '@/lib/formErrors';
import { reminderService } from '@/services/reminder.service';

function formatTanggal(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('id-ID');
  } catch {
    return iso;
  }
}

export function ReminderPage() {
  const [rows, setRows] = useState<OverdueItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasil, setHasil] = useState<ReminderHasil | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setRows(await reminderService.terlambat());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleJalankan() {
    setIsRunning(true);
    setError(null);
    try {
      setHasil(await reminderService.jalankan());
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <Typography variant="h2">Overdue Reminder</Typography>
            <Typography variant="muted">
              Peminjaman berstatus Disetujui yang melewati tanggal kembali. Job otomatis berjalan
              harian lewat node-cron; tombol di samping menjalankannya sekarang untuk demo.
            </Typography>
          </div>
          <Button isLoading={isRunning} onClick={() => void handleJalankan()}>
            Jalankan Sekarang
          </Button>
        </div>

        {hasil && (
          <div
            role="status"
            className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-2.5 text-sm text-indigo-200"
          >
            {hasil.jumlahTerlambat === 0
              ? 'Tidak ada peminjaman terlambat.'
              : `${hasil.jumlahTerlambat} peminjaman terlambat diproses.`}{' '}
            Target: {hasil.target === 'discord' ? 'Discord webhook' : 'log server'} · terkirim:{' '}
            {hasil.terkirim ? 'ya' : 'tidak'}
            {hasil.pesan ? ` · ${hasil.pesan}` : ''}
          </div>
        )}

        {error && (
          <ErrorBanner
            message={error}
            action={
              <Button variant="secondary" size="sm" onClick={() => void load()}>
                Coba lagi
              </Button>
            }
          />
        )}

        {isLoading ? (
          <LoadingState label="Memuat peminjaman terlambat..." />
        ) : rows.length === 0 ? (
          <EmptyState
            title="Tidak ada keterlambatan"
            description="Semua peminjaman yang disetujui masih dalam tenggat."
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900/80 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Peminjam</th>
                  <th className="px-4 py-3 font-medium">Kode</th>
                  <th className="px-4 py-3 font-medium">Tenggat</th>
                  <th className="px-4 py-3 font-medium">Terlambat</th>
                  <th className="px-4 py-3 font-medium">Item</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rows.map((row) => (
                  <tr key={row.peminjamanId} className="bg-slate-900/40">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-100">{row.namaPeminjam}</div>
                      <div className="text-xs text-slate-400">{row.email}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-400">
                      {row.kodeVerifikasi.slice(0, 8)}
                    </td>
                    <td className="px-4 py-3 text-slate-300">{formatTanggal(row.tanggalKembali)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={row.hariTerlambat > 3 ? 'danger' : 'warning'}>
                        {row.hariTerlambat} hari
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      {row.item.map((item) => `${item.nama} x${item.jumlah}`).join(', ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
