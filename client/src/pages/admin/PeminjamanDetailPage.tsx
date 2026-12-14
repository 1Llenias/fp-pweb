import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import {
  ErrorCodes,
  STATUS_PEMINJAMAN_LABEL,
  type AuditLogItem,
  type Peminjaman,
} from '@fp-pweb/shared';
import { Badge, Button, Textarea, Typography } from '@/components/atoms';
import {
  EmptyState,
  ErrorBanner,
  FormField,
  LoadingState,
  StatusPill,
} from '@/components/molecules';
import { BeritaAcaraModal } from '@/components/organisms/BeritaAcaraModal';
import { AppShell } from '@/components/templates/AppShell';
import { useAuth } from '@/context/AuthContext';
import { ApiClientError } from '@/lib/apiClient';
import { getErrorMessage, getFieldErrors } from '@/lib/formErrors';
import { formatDate, formatDateTime } from '@/lib/format';
import {
  PEMINJAMAN_ACTION_LABEL,
  formatKodePeminjaman,
  getAllowedActions,
  getDisplayStatus,
} from '@/lib/peminjamanStatus';
import { alatService } from '@/services/alat.service';
import { auditService } from '@/services/audit.service';
import { peminjamanService } from '@/services/peminjaman.service';
import type { PeminjamanAction } from '@/types/peminjaman.types';

const CONFIRM_COPY: Record<PeminjamanAction, string> = {
  setujui:
    'Setujui pengajuan ini? Stok setiap item akan dipotong dan tindakan tercatat di audit log.',
  tolak: 'Tolak pengajuan ini? Alasan penolakan wajib diisi dan terlihat oleh peminjam.',
  kembalikan:
    'Catat pengembalian pengajuan ini? Stok akan ditambahkan kembali dan tindakan tercatat di audit log.',
};

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <Typography variant="caption" as="p" className="uppercase tracking-wide text-slate-500">
        {label}
      </Typography>
      <div className="text-sm text-slate-700">{children}</div>
    </div>
  );
}

export function PeminjamanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [data, setData] = useState<Peminjaman | null>(null);
  const [isBeritaAcaraOpen, setIsBeritaAcaraOpen] = useState(false);
  const [stokMap, setStokMap] = useState<Record<string, number>>({});
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [pendingAction, setPendingAction] = useState<PeminjamanAction | null>(null);
  const [alasanTolak, setAlasanTolak] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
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
      .then(async (result) => {
        if (!active) return;
        setData(result);

        const uniqueAlatIds = [...new Set(result.detail.map((item) => item.alatId))];
        const [alatResults, auditResults] = await Promise.all([
          Promise.all(uniqueAlatIds.map((alatId) => alatService.get(alatId).catch(() => null))),
          auditService.list({ entitas: 'Peminjaman', search: result.id, limit: 20 }).catch(() => null),
        ]);

        if (!active) return;
        const nextStok: Record<string, number> = {};
        alatResults.forEach((alat) => {
          if (alat) nextStok[alat.id] = alat.stokTersedia;
        });
        setStokMap(nextStok);
        setAuditLogs(
          auditResults ? auditResults.items.filter((log) => log.entitasId === result.id) : [],
        );
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiClientError && err.status === 404) {
          setNotFound(true);
          return;
        }
        setError(getErrorMessage(err));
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
    setFieldErrors({});

    try {
      const updated =
        pendingAction === 'setujui'
          ? await peminjamanService.setujui(data.id)
          : pendingAction === 'tolak'
            ? await peminjamanService.tolak(data.id, { alasanTolak })
            : await peminjamanService.kembalikan(data.id);

      setData(updated);
      setActionSuccess(
        `${PEMINJAMAN_ACTION_LABEL[pendingAction]} berhasil. Status sekarang: ${
          STATUS_PEMINJAMAN_LABEL[updated.status]
        }.`,
      );
      setPendingAction(null);
      setAlasanTolak('');
      setReloadKey((key) => key + 1);
    } catch (err: unknown) {
      setFieldErrors(getFieldErrors(err));
      if (err instanceof ApiClientError && err.code === ErrorCodes.INVALID_STATUS_TRANSITION) {
        setActionError(`${err.message} Data dimuat ulang.`);
        setPendingAction(null);
        setReloadKey((key) => key + 1);
      } else {
        setActionError(getErrorMessage(err));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading && !data) {
    return (
      <AppShell>
        <LoadingState label="Memuat detail pengajuan..." />
      </AppShell>
    );
  }

  if (notFound) {
    return (
      <AppShell>
        <EmptyState
          title="Pengajuan tidak ditemukan"
          description="ID pengajuan tidak ada atau sudah dihapus."
          action={
            <Link to="/admin/peminjaman">
              <Button variant="secondary" size="sm">
                Kembali ke daftar
              </Button>
            </Link>
          }
        />
      </AppShell>
    );
  }

  if (!data) {
    return (
      <AppShell>
        <div className="space-y-3">
          <ErrorBanner message={error ?? 'Gagal memuat detail pengajuan.'} onDismiss={() => setError(null)} />
          <Button variant="secondary" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
            Coba lagi
          </Button>
        </div>
      </AppShell>
    );
  }

  const display = getDisplayStatus(data.status, data.tanggalKembali);
  const allowedActions = getAllowedActions(data.status);
  const totalUnit = data.detail.reduce((sum, item) => sum + item.jumlah, 0);
  const kurangStok = data.detail.filter((row) => {
    const tersedia = stokMap[row.alatId];
    return tersedia !== undefined && row.jumlah > tersedia;
  });

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="space-y-3">
          <Link to="/admin/peminjaman" className="text-sm text-slate-500 hover:text-slate-700">
            ← Kembali ke daftar pengajuan
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">Detail pengajuan</Badge>
            <Badge tone="neutral">{formatKodePeminjaman(data)}</Badge>
            <StatusPill label={display.label} tone={display.tone} />
            {data.diprosesPada && !data.diprosesOlehId && (
              <Badge tone="neutral">Auto-Approve</Badge>
            )}
          </div>
          <Typography variant="h1">Detail Pengajuan</Typography>
          <Typography variant="muted">
            Dibuat {formatDateTime(data.createdAt)} · {data.detail.length} jenis alat · {totalUnit}{' '}
            unit · Verifikasi:{' '}
            <Link
              to={`/verify/${data.kodeVerifikasi}`}
              target="_blank"
              rel="noreferrer"
              className="font-mono text-xs text-[#1462D8] hover:underline"
            >
              {data.kodeVerifikasi}
            </Link>
          </Typography>
          {(data.status === 'DISETUJUI' || data.status === 'DIKEMBALIKAN') && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button size="sm" variant="secondary" onClick={() => setIsBeritaAcaraOpen(true)}>
                Berita Acara &amp; TTD Digital
              </Button>
              <Link to={`/verify/${data.kodeVerifikasi}`} target="_blank" rel="noreferrer">
                <Button size="sm" variant="ghost">
                  Buka /verify Publik
                </Button>
              </Link>
            </div>
          )}
        </div>

        {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
        {actionSuccess && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">
            {actionSuccess}
          </div>
        )}
        {actionError && <ErrorBanner message={actionError} onDismiss={() => setActionError(null)} />}

        <section className="grid gap-5 rounded-xl border border-sky-100 bg-white shadow-[0_10px_24px_-14px_rgba(20,98,216,0.14)] p-5 sm:grid-cols-2 lg:grid-cols-3">
          <Info label="Peminjam">
            <p className="font-medium">{data.user?.name ?? data.userId}</p>
            <p className="text-xs text-slate-500">{data.user?.email ?? '—'}</p>
          </Info>
          <Info label="Tanggal pinjam">{formatDate(data.tanggalPinjam)}</Info>
          <Info label="Rencana kembali">{formatDate(data.tanggalKembali)}</Info>
          <Info label="Diproses pada">{formatDateTime(data.diprosesPada)}</Info>
          <Info label="Tanggal dikembalikan">{formatDateTime(data.dikembalikanPada)}</Info>
          <Info label="Keperluan">{data.keperluan ?? '—'}</Info>
          {data.alasanTolak && (
            <div className="sm:col-span-2 lg:col-span-3">
              <Info label="Alasan penolakan">
                <span className="text-rose-700">{data.alasanTolak}</span>
              </Info>
            </div>
          )}
        </section>

        <section className="space-y-3">
          <Typography variant="h3">Item yang diajukan</Typography>
          <div className="overflow-x-auto rounded-xl border border-sky-100">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-[#F4F8FF] text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Alat
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Jumlah
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Stok tersedia saat ini
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.detail.map((row) => {
                  const tersedia = stokMap[row.alatId];
                  const tidakCukup = tersedia !== undefined && row.jumlah > tersedia;
                  return (
                    <tr key={row.id} className="border-t border-sky-100">
                      <td className="px-4 py-3 text-slate-700">
                        <Link
                          to={`/alat/${row.alatId}`}
                          className="text-[#1462D8] hover:text-[#0F4CB8]"
                        >
                          {row.alat?.nama ?? row.alatId}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{row.jumlah}</td>
                      <td className={`px-4 py-3 ${tidakCukup ? 'text-rose-700' : 'text-slate-600'}`}>
                        {tersedia === undefined ? '—' : tersedia}
                        {tidakCukup && ' (tidak cukup)'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {data.status === 'DIAJUKAN' && kurangStok.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-700">
              Persetujuan akan ditolak backend karena stok tidak cukup:{' '}
              {kurangStok
                .map(
                  (row) =>
                    `${row.alat?.nama ?? row.alatId} (diminta ${row.jumlah}, tersedia ${stokMap[row.alatId]})`,
                )
                .join(', ')}
              .
            </div>
          )}
        </section>

        <section className="space-y-3 rounded-xl border border-sky-100 bg-white shadow-[0_10px_24px_-14px_rgba(20,98,216,0.14)] p-5">
          <Typography variant="h3">Aksi</Typography>

          {allowedActions.length === 0 ? (
            <Typography variant="muted">
              Tidak ada aksi yang tersedia untuk status {STATUS_PEMINJAMAN_LABEL[data.status]}.
            </Typography>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {allowedActions.map((action) => (
                  <Button
                    key={action}
                    variant={action === 'tolak' ? 'danger' : 'primary'}
                    size="sm"
                    disabled={isSubmitting}
                    onClick={() => {
                      setPendingAction(action);
                      setActionError(null);
                      setActionSuccess(null);
                      setFieldErrors({});
                    }}
                  >
                    {PEMINJAMAN_ACTION_LABEL[action]}
                  </Button>
                ))}
              </div>

              {pendingAction && (
                <div className="space-y-3 rounded-lg border border-sky-200 bg-[#F8FBFF] p-4">
                  <Typography variant="body">{CONFIRM_COPY[pendingAction]}</Typography>

                  {pendingAction === 'tolak' && (
                    <FormField
                      label="Alasan penolakan"
                      htmlFor="alasanTolak"
                      error={fieldErrors.alasanTolak}
                      hint="Minimal 5 karakter. Alasan disimpan di database dan terlihat oleh peminjam."
                    >
                      <Textarea
                        id="alasanTolak"
                        rows={3}
                        value={alasanTolak}
                        hasError={Boolean(fieldErrors.alasanTolak)}
                        onChange={(event) => setAlasanTolak(event.target.value)}
                        placeholder="Contoh: alat sedang dipakai untuk praktikum kelas lain."
                      />
                    </FormField>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant={pendingAction === 'tolak' ? 'danger' : 'primary'}
                      size="sm"
                      isLoading={isSubmitting}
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
                        setAlasanTolak('');
                        setFieldErrors({});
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
          <Typography variant="h3">Riwayat Audit</Typography>
          {auditLogs.length === 0 ? (
            <Typography variant="muted">Belum ada catatan audit untuk pengajuan ini.</Typography>
          ) : (
            <ol className="space-y-3">
              {auditLogs.map((entry) => (
                <li key={entry.id} className="flex gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#1462D8]" aria-hidden />
                  <div className="space-y-0.5">
                    <Typography variant="body" as="p" className="font-medium">
                      {entry.aksi}
                    </Typography>
                    <Typography variant="caption" as="p">
                      {entry.user?.name ?? 'Sistem'} · {formatDateTime(entry.createdAt)}
                    </Typography>
                    {entry.alasan && (
                      <Typography variant="caption" as="p" className="text-slate-600">
                        “{entry.alasan}”
                      </Typography>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <BeritaAcaraModal
        isOpen={isBeritaAcaraOpen}
        onClose={() => setIsBeritaAcaraOpen(false)}
        peminjaman={data}
        adminName={user?.name}
      />
    </AppShell>
  );
}
