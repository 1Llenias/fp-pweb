import { useCallback, useEffect, useState } from 'react';
import type { TrustRingkasan } from '@fp-pweb/shared';
import { Badge, Button, Typography } from '@/components/atoms';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/molecules';
import { AppShell } from '@/components/templates/AppShell';
import { getErrorMessage } from '@/lib/formErrors';
import { trustService } from '@/services/trust.service';

const AMBANG_AUTO_APPROVE = 80;

function toneSkor(skor: number): 'success' | 'warning' | 'danger' {
  if (skor >= AMBANG_AUTO_APPROVE) return 'success';
  if (skor >= 60) return 'warning';
  return 'danger';
}

export function TrustScorePage() {
  const [rows, setRows] = useState<TrustRingkasan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setRows(await trustService.list());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleRecompute(userId: string, nama: string) {
    setBusyId(userId);
    setError(null);
    try {
      const rincian = await trustService.hitungUlang(userId);
      setRows((current) =>
        current.map((row) => (row.userId === userId ? { ...row, skor: rincian.skor, rincian } : row)),
      );
      setFlash(`Trust score ${nama} dihitung ulang: ${rincian.skor}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="space-y-1">
          <Typography variant="h2">Trust Score &amp; Auto-Approve</Typography>
          <Typography variant="muted">
            Skor dihitung dari seluruh riwayat pengembalian. Ambang auto-approve:{' '}
            {AMBANG_AUTO_APPROVE} (maksimal 3 item, hanya alat bertanda boleh auto-approve).
          </Typography>
        </div>

        {flash && (
          <div
            role="status"
            className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-sm text-emerald-300"
          >
            {flash}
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
          <LoadingState label="Memuat trust score..." />
        ) : rows.length === 0 ? (
          <EmptyState title="Belum ada pengguna" description="Data pengguna akan muncul di sini." />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900/80 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Pengguna</th>
                  <th className="px-4 py-3 font-medium">Skor</th>
                  <th className="px-4 py-3 font-medium">Tepat Waktu</th>
                  <th className="px-4 py-3 font-medium">Terlambat</th>
                  <th className="px-4 py-3 font-medium">Ditolak</th>
                  <th className="px-4 py-3 font-medium">Dipinjam</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rows.map((row) => (
                  <tr key={row.userId} className="bg-slate-900/40">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-100">{row.name}</div>
                      <div className="text-xs text-slate-400">
                        {row.email} · {row.role}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={toneSkor(row.skor)}>{row.skor}</Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-300">{row.rincian.tepatWaktu}</td>
                    <td className="px-4 py-3 text-slate-300">
                      {row.rincian.terlambat}
                      {row.rincian.sedangTerlambat > 0 && (
                        <span className="ml-1 text-rose-300">
                          ({row.rincian.sedangTerlambat} aktif)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-300">{row.rincian.ditolak}</td>
                    <td className="px-4 py-3 text-slate-300">{row.rincian.sedangDipinjam}</td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="secondary"
                        size="sm"
                        isLoading={busyId === row.userId}
                        onClick={() => void handleRecompute(row.userId, row.name)}
                      >
                        Hitung ulang
                      </Button>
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
