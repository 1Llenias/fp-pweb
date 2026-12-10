import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { Badge, Button, Textarea, Typography } from '@/components/atoms';
import {
  EmptyState,
  ErrorBanner,
  FormField,
  LoadingState,
  StatusPill,
} from '@/components/molecules';
import { Navbar } from '@/components/organisms';
import { MainLayout } from '@/components/templates';
import { useHealth } from '@/hooks/useHealth';
import { ApiClientError } from '@/lib/apiClient';
import { formatDate, formatDateTime } from '@/lib/format';
import {
  PEMINJAMAN_ACTION_LABEL,
  PEMINJAMAN_STATUS_LABEL,
  getAllowedActions,
  getDisplayStatus,
} from '@/lib/peminjamanStatus';
import { peminjamanService } from '@/services/peminjaman.service';
import type { PeminjamanAction, PeminjamanDetail } from '@/types/peminjaman.types';

const CONFIRM_COPY: Record<PeminjamanAction, string> = {
  approve: 'Setujui pengajuan ini? Stok setiap item akan dipotong dan tindakan tercatat di audit log.',
  reject: 'Tolak pengajuan ini? Alasan wajib diisi dan akan terlihat oleh peminjam.',
  return: 'Catat pengembalian pengajuan ini? Stok akan ditambahkan kembali dan tindakan tercatat di audit log.',
};

const ERROR_COPY = 'Aksi gagal. Muat ulang data lalu coba lagi.';

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <Typography variant="caption" as="p" className="uppercase tracking-wide text-slate-500">
        {label}
      </Typography>
      <div className="text-sm text-slate-200">{children}</div>
    </div>
  );
}

export function PeminjamanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const healthQuery = useHealth();

  const [data, setData] = useState<PeminjamanDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [pendingAction, setPendingAction] = useState<PeminjamanAction | null>(null);
  const [alasan, setAlasan] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setIsLoading(true);
    setError(null);
    setNotFound(false);

    peminjamanService
      .get(id)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiClientError && err.status === 404) {
          setNotFound(true);
          return;
        }
        setError(err instanceof ApiClientError ? err.message : 'Gagal memuat detail pengajuan.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  async function runAction() {
    if (!data || !pendingAction) return;
    setIsSubmitting(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const updated =
        pendingAction === 'approve'
          ? await peminjamanService.approve(data.id)
          : pendingAction === 'reject'
            ? await peminjamanService.reject(data.id, alasan)
            : await peminjamanService.return(data.id);

      setData(updated);
      setActionSuccess(
        `${PEMINJAMAN_ACTION_LABEL[pendingAction]} berhasil. Status sekarang: ${
          PEMINJAMAN_STATUS_LABEL[updated.status]
        }.`,
      );
      setPendingAction(null);
      setAlasan('');
    } catch (err: unknown) {
      if (err instanceof ApiClientError) {
        const rekomendasi = err.code === 'INVALID_STATUS_TRANSITION' ? ' Data dimuat ulang.' : '';
        setActionError(`${err.message}${rekomendasi}`);
        if (err.code === 'INVALID_STATUS_TRANSITION') {
          setPendingAction(null);
          setReloadKey((key) => key + 1);
        }
      } else {
        setActionError(ERROR_COPY);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const header = (
    <Navbar
      health={healthQuery.data}
      isHealthLoading={healthQuery.isLoading}
      isHealthError={healthQuery.isError}
    />
  );

  if (isLoading && !data) {
    return (
      <MainLayout header={header}>
        <LoadingState label="Memuat detail pengajuan..." />
      </MainLayout>
    );
  }

  if (notFound) {
    return (
      <MainLayout header={header}>
        <EmptyState
          title="Pengajuan tidak ditemukan"
          description="ID pengajuan tidak ada atau sudah dihapus."
          action={
            <Link to="/admin/peminjaman">
              <Button variant="secondary" size="sm">Kembali ke daftar</Button>
            </Link>
          }
        />
      </MainLayout>
    );
  }

  if (!data) {
    return (
      <MainLayout header={header}>
        <div className="space-y-3">
          <ErrorBanner message={error ?? ERROR_COPY} onDismiss={() => setError(null)} />
          <Button variant="secondary" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
            Coba lagi
          </Button>
        </div>
      </MainLayout>
    );
  }

  const display = getDisplayStatus(data.status, data.tanggalKembaliRencana);
  const allowedActions = getAllowedActions(data.status);
  const kurangStok = data.items.filter((row) => row.jumlah > row.stokTersedia);
  const alasanValid = alasan.trim().length >= 5;

  return (
    <MainLayout header={header}>
      <div className="space-y-6">
        <div className="space-y-3">
          <Link to="/admin/peminjaman" className="text-sm text-slate-400 hover:text-slate-200">
            ← Kembali ke daftar pengajuan
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">Detail pengajuan</Badge>
            <Badge tone="neutral">{data.kode}</Badge>
            <StatusPill label={display.label} tone={display.tone} />
          </div>
          <Typography variant="h1">Detail Pengajuan</Typography>
          <Typography variant="muted">
            Dibuat {formatDateTime(data.createdAt)} · {data.jumlahItem} jenis alat ·{' '}
            {data.totalUnit} unit
          </Typography>
        </div>

        {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
        {actionSuccess && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-sm text-emerald-300">
            {actionSuccess}
          </div>
        )}
        {actionError && <ErrorBanner message={actionError} onDismiss={() => setActionError(null)} />}

        <section className="grid gap-5 rounded-xl border border-slate-800 bg-slate-900/40 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <Info label="Peminjam">
            <p className="font-medium">{data.peminjamNama}</p>
            <p className="text-xs text-slate-400">{data.peminjamEmail}</p>
          </Info>
          <Info label="Tanggal pinjam">{formatDate(data.tanggalPinjam)}</Info>
          <Info label="Rencana kembali">{formatDate(data.tanggalKembaliRencana)}</Info>
          <Info label="Diproses oleh">{data.diprosesOleh ?? '—'}</Info>
          <Info label="Tanggal dikembalikan">{formatDate(data.tanggalDikembalikan)}</Info>
          <Info label="Catatan">{data.catatan ?? '—'}</Info>
          {data.alasanPenolakan && (
            <div className="sm:col-span-2 lg:col-span-3">
              <Info label="Alasan penolakan">
                <span className="text-rose-300">{data.alasanPenolakan}</span>
              </Info>
            </div>
          )}
        </section>

        <section className="space-y-3">
          <Typography variant="h3">Item yang diajukan</Typography>
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-slate-900/80 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Alat</th>
                  <th scope="col" className="px-4 py-3 font-medium">Kode</th>
                  <th scope="col" className="px-4 py-3 font-medium">Jumlah</th>
                  <th scope="col" className="px-4 py-3 font-medium">Stok tersedia</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => {
                  const tidakCukup = row.jumlah > row.stokTersedia;
                  return (
                    <tr key={row.id} className="border-t border-slate-800/80">
                      <td className="px-4 py-3 text-slate-200">{row.alatNama}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-400">{row.kodeAlat}</td>
                      <td className="px-4 py-3 text-slate-200">{row.jumlah}</td>
                      <td className={`px-4 py-3 ${tidakCukup ? 'text-rose-300' : 'text-slate-300'}`}>
                        {row.stokTersedia}
                        {tidakCukup && ' (tidak cukup)'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {data.status === 'DIAJUKAN' && kurangStok.length > 0 && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-sm text-amber-300">
              Persetujuan akan ditolak backend karena stok tidak cukup:{' '}
              {kurangStok
                .map((row) => `${row.alatNama} (diminta ${row.jumlah}, tersedia ${row.stokTersedia})`)
                .join(', ')}
              .
            </div>
          )}
        </section>

        <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/40 p-5">
          <Typography variant="h3">Aksi</Typography>

          {allowedActions.length === 0 ? (
            <Typography variant="muted">
              Tidak ada aksi yang tersedia untuk status {PEMINJAMAN_STATUS_LABEL[data.status]}.
            </Typography>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {allowedActions.map((action) => (
                  <Button
                    key={action}
                    variant={action === 'reject' ? 'danger' : 'primary'}
                    size="sm"
                    disabled={isSubmitting}
                    onClick={() => {
                      setPendingAction(action);
                      setActionError(null);
                      setActionSuccess(null);
                    }}
                  >
                    {PEMINJAMAN_ACTION_LABEL[action]}
                  </Button>
                ))}
              </div>

              {pendingAction && (
                <div className="space-y-3 rounded-lg border border-slate-700 bg-slate-950/60 p-4">
                  <Typography variant="body">{CONFIRM_COPY[pendingAction]}</Typography>

                  {pendingAction === 'reject' && (
                    <FormField
                      label="Alasan penolakan"
                      htmlFor="alasan"
                      hint="Minimal 5 karakter. Alasan disimpan di database dan terlihat oleh peminjam."
                    >
                      <Textarea
                        id="alasan"
                        rows={3}
                        value={alasan}
                        onChange={(event) => setAlasan(event.target.value)}
                        placeholder="Contoh: alat sedang dipakai untuk praktikum kelas lain."
                      />
                    </FormField>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant={pendingAction === 'reject' ? 'danger' : 'primary'}
                      size="sm"
                      isLoading={isSubmitting}
                      disabled={pendingAction === 'reject' && !alasanValid}
                      onClick={() => void runAction()}
                    >
                      Konfirmasi
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isSubmitting}
                      onClick={() => {
                        setPendingAction(null);
                        setAlasan('');
                      }}
                    >
                      Batal
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        <section className="space-y-3">
          <Typography variant="h3">Riwayat status</Typography>
          {data.riwayat.length === 0 ? (
            <Typography variant="muted">Belum ada riwayat.</Typography>
          ) : (
            <ol className="space-y-3">
              {data.riwayat.map((entry) => (
                <li key={entry.id} className="flex gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-400" aria-hidden />
                  <div className="space-y-0.5">
                    <Typography variant="body" as="p" className="font-medium">
                      {entry.aksi}
                    </Typography>
                    <Typography variant="caption" as="p">
                      {entry.oleh} · {formatDateTime(entry.at)}
                    </Typography>
                    {entry.catatan && (
                      <Typography variant="caption" as="p" className="text-slate-300">
                        “{entry.catatan}”
                      </Typography>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}
          <Typography variant="caption" as="p" className="text-slate-500">
            Riwayat pada data contoh memakai status; di implementasi asli diambil dari
            AuditLog milik modul D.
          </Typography>
        </section>
      </div>
    </MainLayout>
  );
}
